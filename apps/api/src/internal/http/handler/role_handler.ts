import { and, asc, eq, ne, sql } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { RoleAccess } from '@/common/enums/role';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '@/common/errors/app-error';
import { authPlugin } from '@/common/middleware/auth';
import { db, roleAccesses, user } from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

const CreateRoleSchema = t.Object({
  name: t.String({
    minLength: 2,
    maxLength: 100,
    error: 'Role name must be between 2 and 100 characters',
  }),
  description: t.Optional(
    t.Nullable(
      t.String({
        maxLength: 255,
        error: 'Description must be at most 255 characters',
      }),
    ),
  ),
});

const UpdateRoleSchema = t.Partial(CreateRoleSchema);

function parseRoleIdParam(rawId: string): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    throw new BadRequestError('Role ID must be a positive number');
  }
  return id;
}

function mapRoleResponse(r: typeof roleAccesses.$inferSelect) {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    created_at: r.createdAt.toISOString(),
    updated_at: r.updatedAt.toISOString(),
  };
}

export const roleHandler = new Elysia({ prefix: '/internal/roles' })
  .use(authPlugin)
  .get(
    '/',
    async ({ set }) => {
      const roles = await db
        .select()
        .from(roleAccesses)
        .orderBy(asc(roleAccesses.id));

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Roles retrieved successfully',
        data: roles.map(mapRoleResponse),
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      detail: {
        tags: ['Roles'],
        summary: 'Get role accesses list',
        security: [{ BearerAuth: [] }],
      },
    },
  )
  .post(
    '/',
    async ({ body, set }) => {
      const name = body.name.trim();
      const existing = await db
        .select()
        .from(roleAccesses)
        .where(eq(roleAccesses.name, name))
        .limit(1);

      if (existing.length > 0) {
        throw new ConflictError(`Role '${name}' already exists`);
      }

      const [result] = await db.insert(roleAccesses).values({
        name,
        description: body.description?.trim() || null,
      });

      const [created] = await db
        .select()
        .from(roleAccesses)
        .where(eq(roleAccesses.id, Number(result.insertId)))
        .limit(1);

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Role created successfully',
        data: mapRoleResponse(created),
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      body: CreateRoleSchema,
      detail: {
        tags: ['Roles'],
        summary: 'Create a new role access',
        security: [{ BearerAuth: [] }],
      },
    },
  )
  .put(
    '/:id',
    async ({ params, body, set }) => {
      const roleId = parseRoleIdParam(params.id);

      if (roleId === RoleAccess.SUPER_ADMIN) {
        throw new ForbiddenError('Super Admin role cannot be modified');
      }

      const [existing] = await db
        .select()
        .from(roleAccesses)
        .where(eq(roleAccesses.id, roleId))
        .limit(1);

      if (!existing) {
        throw new NotFoundError(`Role with ID ${roleId} was not found`);
      }

      const updateData: Partial<typeof roleAccesses.$inferInsert> = {};

      if (body.name !== undefined) {
        const nextName = body.name.trim();
        const duplicate = await db
          .select()
          .from(roleAccesses)
          .where(
            and(eq(roleAccesses.name, nextName), ne(roleAccesses.id, roleId)),
          )
          .limit(1);

        if (duplicate.length > 0) {
          throw new ConflictError(`Role '${nextName}' already exists`);
        }
        updateData.name = nextName;
      }

      if (body.description !== undefined) {
        updateData.description = body.description?.trim() || null;
      }

      if (Object.keys(updateData).length > 0) {
        await db
          .update(roleAccesses)
          .set(updateData)
          .where(eq(roleAccesses.id, roleId));
      }

      const [updated] = await db
        .select()
        .from(roleAccesses)
        .where(eq(roleAccesses.id, roleId))
        .limit(1);

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Role updated successfully',
        data: mapRoleResponse(updated),
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      body: UpdateRoleSchema,
      detail: {
        tags: ['Roles'],
        summary: 'Update role access by ID',
        security: [{ BearerAuth: [] }],
      },
    },
  )
  .delete(
    '/:id',
    async ({ params, set }) => {
      const roleId = parseRoleIdParam(params.id);

      if (roleId === RoleAccess.SUPER_ADMIN) {
        throw new ForbiddenError('Super Admin role cannot be deleted');
      }

      const [existing] = await db
        .select()
        .from(roleAccesses)
        .where(eq(roleAccesses.id, roleId))
        .limit(1);

      if (!existing) {
        throw new NotFoundError(`Role with ID ${roleId} was not found`);
      }

      const [assigned] = await db
        .select({ count: sql<number>`count(*)` })
        .from(user)
        .where(eq(user.roleAccess, roleId));

      if (Number(assigned?.count || 0) > 0) {
        throw new ConflictError(
          'Cannot delete role that is currently assigned to users',
        );
      }

      await db.delete(roleAccesses).where(eq(roleAccesses.id, roleId));

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Role deleted successfully',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      detail: {
        tags: ['Roles'],
        summary: 'Delete role access by ID',
        security: [{ BearerAuth: [] }],
      },
    },
  );
