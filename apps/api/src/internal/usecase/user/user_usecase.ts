import type {
  PaginatedResponse,
  UserDto,
} from '@workspace/shared';
import { hashPassword } from 'better-auth/crypto';
import { RoleAccess } from '@/common/enums/role';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
} from '@/common/errors/app-error';
import { getDefaultUserPassword } from '@/config/auth';
import { createScopedLogger } from '@/config/logger';
import type { NewUser, User } from '@/db/schema';
import type {
  CreateUserEntity,
  GetUsersQueryEntity,
  UpdateUserEntity,
  UserResponseEntity,
} from '@/internal/entity/user_entity';
import type { IUserRepository } from '@/internal/repository/mysql/user_repository';

export interface AuthContext {
  id: string;
  role_access: number;
}

export interface IUserUseCase {
  createUser(dto: CreateUserEntity): Promise<UserDto>;
  getUserById(id: string, authContext?: AuthContext): Promise<UserDto>;
  getUsers(query: GetUsersQueryEntity): Promise<PaginatedResponse<UserDto>>;
  updateUser(
    id: string,
    dto: UpdateUserEntity,
    authContext?: AuthContext,
  ): Promise<UserDto>;
  resetPassword(id: string, authContext?: AuthContext): Promise<UserDto>;
  deleteUser(id: string, authContext?: AuthContext): Promise<void>;
}

export class UserUseCase implements IUserUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  private readonly logger = createScopedLogger('UserUseCase');

  private mapToUserResponse(record: User): UserDto {
    return {
      id: record.id,
      name: record.name,
      email: record.email,
      email_verified: record.emailVerified,
      role_access: record.roleAccess ?? 3,
      status: record.status ?? 1,
      created_at: record.createdAt.toISOString(),
      updated_at: record.updatedAt.toISOString(),
    };
  }

  async createUser(dto: CreateUserEntity): Promise<UserDto> {
    try {
      const normalizedEmail = dto.email.toLowerCase().trim();

      const existingUser =
        await this.userRepository.findByEmail(normalizedEmail);
      if (existingUser) {
        throw new ConflictError(
          `Email '${normalizedEmail}' is already registered`,
        );
      }

      const rawPassword = dto.password?.trim()
        ? dto.password
        : getDefaultUserPassword();
      const hashedPassword = await hashPassword(rawPassword);

      const newUser = await this.userRepository.createWithCredential(
        {
          name: dto.name.trim(),
          email: normalizedEmail,
          emailVerified: true,
          roleAccess: dto.role_access ?? 3,
          status: dto.status ?? 1,
        },
        hashedPassword,
      );

      return this.mapToUserResponse(newUser);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError();
    }
  }

  async getUserById(id: string, authContext?: AuthContext): Promise<UserDto> {
    try {
      if (
        authContext &&
        authContext.role_access === RoleAccess.USER &&
        authContext.id !== id
      ) {
        throw new ForbiddenError(
          "You do not have permission to view other users' profiles",
        );
      }

      const found = await this.userRepository.findById(id);
      if (!found) {
        throw new NotFoundError(`User with ID ${id} was not found`);
      }

      return this.mapToUserResponse(found);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError();
    }
  }

  async getUsers(
    query: GetUsersQueryEntity,
  ): Promise<PaginatedResponse<UserDto>> {
    const funcName = 'getUsers';

    try {
      const result = await this.userRepository.findMany(query);

      return {
        data: result.data.map((item) => this.mapToUserResponse(item)),
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      };
    } catch (error: any) {
      this.logger.error({ err: error, errMessage: error.message }, funcName);

      if (error instanceof AppError) throw error;
      throw new InternalServerError();
    }
  }

  async updateUser(
    id: string,
    dto: UpdateUserEntity,
    authContext?: AuthContext,
  ): Promise<UserDto> {
    try {
      if (authContext && authContext.role_access === RoleAccess.USER) {
        if (authContext.id !== id) {
          throw new ForbiddenError(
            "You do not have permission to update other users' profiles",
          );
        }
        if (dto.role_access !== undefined) {
          throw new ForbiddenError(
            'You do not have permission to modify role access levels',
          );
        }
      }

      const updatedUser =
        await this.userRepository.updateWithTransactionAndLock(
          id,
          async (lockedUser, tx) => {
            const userData: Partial<NewUser> = {};
            let hashedPassword: string | undefined;

            if (dto.name !== undefined) {
              userData.name = dto.name.trim();
            }

            if (dto.email !== undefined) {
              const normalizedEmail = dto.email.toLowerCase().trim();
              if (normalizedEmail !== lockedUser.email) {
                const emailUser = await this.userRepository.findByEmail(
                  normalizedEmail,
                  tx,
                );
                if (emailUser) {
                  throw new ConflictError(
                    `Email '${normalizedEmail}' is already registered`,
                  );
                }
              }
              userData.email = normalizedEmail;
            }

            if (dto.password !== undefined) {
              hashedPassword = await hashPassword(dto.password);
            }

            if (dto.role_access !== undefined) {
              userData.roleAccess = dto.role_access;
            }

            if (dto.status !== undefined) {
              userData.status = dto.status;
            }

            return { userData, hashedPassword };
          },
        );

      return this.mapToUserResponse(updatedUser);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError();
    }
  }

  async resetPassword(id: string, authContext?: AuthContext): Promise<UserDto> {
    try {
      if (
        authContext &&
        authContext.role_access !== RoleAccess.SUPER_ADMIN &&
        authContext.role_access !== RoleAccess.ADMIN
      ) {
        throw new ForbiddenError(
          'You do not have permission to reset user passwords',
        );
      }

      const hashedPassword = await hashPassword(getDefaultUserPassword());
      const updatedUser =
        await this.userRepository.updateWithTransactionAndLock(
          id,
          async () => ({
            userData: {},
            hashedPassword,
          }),
        );

      return this.mapToUserResponse(updatedUser);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError();
    }
  }

  async deleteUser(id: string, authContext?: AuthContext): Promise<void> {
    try {
      if (authContext && authContext.role_access !== RoleAccess.SUPER_ADMIN) {
        throw new ForbiddenError('Only Super Admin can delete user accounts');
      }

      if (authContext && authContext.id === id) {
        throw new ForbiddenError('Cannot delete your own account');
      }

      const existingUser = await this.userRepository.findById(id);
      if (!existingUser) {
        throw new NotFoundError(`User with ID ${id} was not found`);
      }

      await this.userRepository.delete(id);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new InternalServerError();
    }
  }
}
