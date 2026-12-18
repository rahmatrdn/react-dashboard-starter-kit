import { randomUUID } from 'node:crypto';
import { and, desc, eq, like, or, sql } from 'drizzle-orm';
import {
  AppError,
  ConflictError,
  InternalServerError,
  NotFoundError,
} from '@/common/errors/app-error';
import { account, db, type NewUser, type User, user } from '@/db';
import type { GetUsersQueryEntity } from '@/internal/entity/user_entity';

export type TransactionClient = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

export interface PaginatedUsersResult {
  data: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IUserRepository {
  createWithCredential(
    data: Omit<NewUser, 'id'>,
    hashedPassword: string,
  ): Promise<User>;
  findById(id: string, tx?: TransactionClient): Promise<User | null>;
  findByEmail(email: string, tx?: TransactionClient): Promise<User | null>;
  findMany(params: GetUsersQueryEntity): Promise<PaginatedUsersResult>;
  delete(id: string): Promise<boolean>;
  updateWithTransactionAndLock(
    id: string,
    mutator: (
      lockedUser: User,
      tx: TransactionClient,
    ) => Promise<{ userData: Partial<NewUser>; hashedPassword?: string }>,
  ): Promise<User>;
}

export class UserRepository implements IUserRepository {
  constructor(private readonly interfaceName: string = 'IUserRepository') {}

  async createWithCredential(
    data: Omit<NewUser, 'id'>,
    hashedPassword: string,
  ): Promise<User> {
    const funcName = 'createWithCredential';
    try {
      const userId = randomUUID();

      await db.transaction(async (tx) => {
        await tx.insert(user).values({
          ...data,
          id: userId,
        });

        await tx.insert(account).values({
          id: randomUUID(),
          accountId: userId,
          providerId: 'credential',
          userId,
          password: hashedPassword,
        });
      });

      const createdUser = await this.findById(userId);
      if (!createdUser) {
        throw new InternalServerError('Failed to retrieve user after creation');
      }

      return createdUser;
    } catch (error: any) {
      if (error instanceof AppError) throw error;

      if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
        throw new ConflictError('User with this email already exists');
      }

      throw new InternalServerError(
        `[${this.interfaceName}.${funcName}] ${error.message || error}`,
      );
    }
  }

  async findById(id: string, tx?: TransactionClient): Promise<User | null> {
    const funcName = 'findById';
    try {
      const client = tx || db;
      const result = await client
        .select()
        .from(user)
        .where(eq(user.id, id))
        .limit(1);
      return result[0] || null;
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError(
        `[${this.interfaceName}.${funcName}] ${error.message || error}`,
      );
    }
  }

  async findByEmail(
    email: string,
    tx?: TransactionClient,
  ): Promise<User | null> {
    const funcName = 'findByEmail';
    try {
      const client = tx || db;
      const result = await client
        .select()
        .from(user)
        .where(eq(user.email, email.toLowerCase().trim()))
        .limit(1);
      return result[0] || null;
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError(
        `[${this.interfaceName}.${funcName}] ${error.message || error}`,
      );
    }
  }

  async findMany(params: GetUsersQueryEntity): Promise<PaginatedUsersResult> {
    const funcName = 'findMany';

    try {
      const page = Math.max(1, params.page || 1);
      const limit = Math.max(1, Math.min(100, params.limit || 10));
      const offset = (page - 1) * limit;

      const conditions = [];

      if (params.search?.trim()) {
        const keyword = `%${params.search.trim()}%`;
        conditions.push(or(like(user.name, keyword), like(user.email, keyword)));
      }

      if (params.role_access !== undefined) {
        conditions.push(eq(user.roleAccess, params.role_access));
      }

      if (params.status !== undefined) {
        conditions.push(eq(user.status, params.status));
      }

      const whereClause =
        conditions.length > 0 ? and(...conditions) : undefined;

      const totalResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(user)
        .where(whereClause);

      const total = Number(totalResult[0]?.count || 0);

      const data = await db
        .select()
        .from(user)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(user.createdAt));

      const totalPages = Math.ceil(total / limit);

      return {
        data,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError(
        `[${this.interfaceName}.${funcName}] ${error.message || error}`,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    const funcName = 'delete';
    try {
      const [result] = await db.delete(user).where(eq(user.id, id));
      return result.affectedRows > 0;
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError(
        `[${this.interfaceName}.${funcName}] ${error.message || error}`,
      );
    }
  }

  async updateWithTransactionAndLock(
    id: string,
    mutator: (
      lockedUser: User,
      tx: TransactionClient,
    ) => Promise<{ userData: Partial<NewUser>; hashedPassword?: string }>,
  ): Promise<User> {
    const funcName = 'updateWithTransactionAndLock';
    try {
      return await db.transaction(async (tx) => {
        const [lockedUser] = await tx
          .select()
          .from(user)
          .where(eq(user.id, id))
          .for('update');

        if (!lockedUser) {
          throw new NotFoundError(`User with ID ${id} was not found`);
        }

        const { userData, hashedPassword } = await mutator(lockedUser, tx);

        if (Object.keys(userData).length > 0) {
          await tx.update(user).set(userData).where(eq(user.id, id));
        }

        if (hashedPassword) {
          const existingAccount = await tx
            .select()
            .from(account)
            .where(
              and(eq(account.userId, id), eq(account.providerId, 'credential')),
            )
            .limit(1);

          if (existingAccount.length > 0) {
            await tx
              .update(account)
              .set({ password: hashedPassword })
              .where(eq(account.id, existingAccount[0].id));
          } else {
            await tx.insert(account).values({
              id: randomUUID(),
              accountId: id,
              providerId: 'credential',
              userId: id,
              password: hashedPassword,
            });
          }
        }

        const [updatedUser] = await tx
          .select()
          .from(user)
          .where(eq(user.id, id));

        return updatedUser || lockedUser;
      });
    } catch (error: any) {
      if (error instanceof AppError) throw error;

      if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
        throw new ConflictError('User with this email already exists');
      }

      throw new InternalServerError(
        `[${this.interfaceName}.${funcName}] ${error.message || error}`,
      );
    }
  }
}
