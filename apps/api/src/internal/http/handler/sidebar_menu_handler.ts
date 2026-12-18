import type { SidebarMenuDto } from '@workspace/shared';
import { Elysia, t } from 'elysia';
import { RoleAccess } from '@/common/enums/role';
import { BadRequestError } from '@/common/errors/app-error';
import { authPlugin } from '@/common/middleware/auth';
import { jsonResponse } from '@/internal/presenter/json';
import type { SidebarMenuWithRoles } from '@/internal/repository/mysql/sidebar_menu_repository';
import { SidebarMenuUseCase } from '@/internal/usecase/sidebar_menu_usecase';

const CreateSidebarMenuSchema = t.Object({
  parent_id: t.Optional(t.Nullable(t.Number({ minimum: 1 }))),
  title: t.String({
    minLength: 1,
    maxLength: 100,
    error: 'Menu title must be between 1 and 100 characters',
  }),
  path: t.Optional(
    t.Nullable(
      t.String({
        maxLength: 255,
        error: 'Path must be at most 255 characters',
      }),
    ),
  ),
  icon: t.Optional(
    t.Nullable(
      t.String({
        maxLength: 100,
        error: 'Icon must be at most 100 characters',
      }),
    ),
  ),
  sort_order: t.Optional(t.Number({ minimum: 0 })),
  is_active: t.Optional(t.Boolean()),
  role_access_ids: t.Optional(t.Array(t.Number({ minimum: 1 }))),
});

const UpdateSidebarMenuSchema = t.Partial(CreateSidebarMenuSchema);

const ReorderSidebarMenusSchema = t.Object({
  items: t.Array(
    t.Object({
      id: t.Number({ minimum: 1 }),
      sort_order: t.Number({ minimum: 0 }),
      parent_id: t.Optional(t.Nullable(t.Number({ minimum: 1 }))),
    }),
  ),
});

function parseMenuIdParam(rawId: string): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    throw new BadRequestError('Sidebar menu ID must be a positive number');
  }
  return id;
}

function mapSidebarMenuResponse(item: SidebarMenuWithRoles): SidebarMenuDto {
  return {
    id: item.menu.id,
    parent_id: item.menu.parentId,
    title: item.menu.title,
    path: item.menu.path,
    icon: item.menu.icon,
    sort_order: item.menu.sortOrder,
    is_active: item.menu.isActive,
    role_access_ids: item.roleAccessIds,
    created_at: item.menu.createdAt.toISOString(),
    updated_at: item.menu.updatedAt.toISOString(),
  };
}

const useCase = new SidebarMenuUseCase();

export const sidebarMenuHandler = new Elysia({
  prefix: '/internal/sidebar-menus',
})
  .use(authPlugin)
  .get(
    '/my',
    async ({ currentUser, set }) => {
      const roleId = currentUser?.role_access ?? RoleAccess.USER;
      const items = await useCase.listForRole(roleId);

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'User sidebar menus retrieved successfully',
        data: items.map(mapSidebarMenuResponse),
      });
    },
    {
      isAuth: true,
      detail: {
        tags: ['Sidebar Menus'],
        summary: 'Get active sidebar menus for the current user role',
        security: [{ BearerAuth: [] }],
      },
    },
  )
  .get(
    '/',
    async ({ set }) => {
      const items = await useCase.listAll();

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Sidebar menus retrieved successfully',
        data: items.map(mapSidebarMenuResponse),
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      detail: {
        tags: ['Sidebar Menus'],
        summary: 'Get all sidebar menus with role access mappings',
        security: [{ BearerAuth: [] }],
      },
    },
  )
  .post(
    '/',
    async ({ body, set }) => {
      const created = await useCase.create({
        parentId: body.parent_id ?? null,
        title: body.title,
        path: body.path ?? null,
        icon: body.icon ?? null,
        sortOrder: body.sort_order ?? 0,
        isActive: body.is_active ?? true,
        roleAccessIds: body.role_access_ids ?? [],
      });

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Sidebar menu created successfully',
        data: mapSidebarMenuResponse(created),
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      body: CreateSidebarMenuSchema,
      detail: {
        tags: ['Sidebar Menus'],
        summary: 'Create a new sidebar menu',
        security: [{ BearerAuth: [] }],
      },
    },
  )
  .patch(
    '/reorder',
    async ({ body, set }) => {
      await useCase.reorder(
        body.items.map((item) => ({
          id: item.id,
          sortOrder: item.sort_order,
          parentId: item.parent_id,
        })),
      );

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Sidebar menus reordered successfully',
        data: null,
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      body: ReorderSidebarMenusSchema,
      detail: {
        tags: ['Sidebar Menus'],
        summary: 'Reorder sidebar menus',
        security: [{ BearerAuth: [] }],
      },
    },
  )
  .put(
    '/:id',
    async ({ params, body, set }) => {
      const id = parseMenuIdParam(params.id);
      const updated = await useCase.update(id, {
        parentId: body.parent_id,
        title: body.title,
        path: body.path,
        icon: body.icon,
        sortOrder: body.sort_order,
        isActive: body.is_active,
        roleAccessIds: body.role_access_ids,
      });

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Sidebar menu updated successfully',
        data: mapSidebarMenuResponse(updated),
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      body: UpdateSidebarMenuSchema,
      detail: {
        tags: ['Sidebar Menus'],
        summary: 'Update a sidebar menu',
        security: [{ BearerAuth: [] }],
      },
    },
  )
  .delete(
    '/:id',
    async ({ params, set }) => {
      const id = parseMenuIdParam(params.id);
      await useCase.remove(id);

      return jsonResponse({
        set,
        statusCode: 200,
        message: 'Sidebar menu deleted successfully',
        data: null,
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      detail: {
        tags: ['Sidebar Menus'],
        summary: 'Delete a sidebar menu',
        security: [{ BearerAuth: [] }],
      },
    },
  );
