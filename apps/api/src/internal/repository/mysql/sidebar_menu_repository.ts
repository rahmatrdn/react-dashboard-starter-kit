import { and, asc, eq } from 'drizzle-orm';
import {
  db,
  roleMenuAccesses,
  type SidebarMenuRecord,
  sidebarMenus,
} from '@/db';

export interface SidebarMenuWithRoles {
  menu: SidebarMenuRecord;
  roleAccessIds: number[];
}

export interface CreateSidebarMenuInput {
  parentId?: number | null;
  title: string;
  path?: string | null;
  icon?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  roleAccessIds?: number[];
}

export interface UpdateSidebarMenuInput {
  parentId?: number | null;
  title?: string;
  path?: string | null;
  icon?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  roleAccessIds?: number[];
}

export interface ReorderSidebarMenuItemInput {
  id: number;
  sortOrder: number;
  parentId?: number | null;
}

export class SidebarMenuRepository {
  async findAllWithRoles(): Promise<SidebarMenuWithRoles[]> {
    const menus = await db
      .select()
      .from(sidebarMenus)
      .orderBy(asc(sidebarMenus.sortOrder), asc(sidebarMenus.id));

    const accesses = await db
      .select()
      .from(roleMenuAccesses)
      .where(eq(roleMenuAccesses.canView, true));

    const rolesByMenu = new Map<number, number[]>();
    for (const access of accesses) {
      const list = rolesByMenu.get(access.sidebarMenuId) ?? [];
      list.push(access.roleAccessId);
      rolesByMenu.set(access.sidebarMenuId, list);
    }

    return menus.map((menu) => ({
      menu,
      roleAccessIds: rolesByMenu.get(menu.id) ?? [],
    }));
  }

  async findActiveByRoleAccessId(
    roleAccessId: number,
  ): Promise<SidebarMenuWithRoles[]> {
    const rows = await db
      .select({
        menu: sidebarMenus,
      })
      .from(sidebarMenus)
      .innerJoin(
        roleMenuAccesses,
        and(
          eq(roleMenuAccesses.sidebarMenuId, sidebarMenus.id),
          eq(roleMenuAccesses.roleAccessId, roleAccessId),
          eq(roleMenuAccesses.canView, true),
        ),
      )
      .where(eq(sidebarMenus.isActive, true))
      .orderBy(asc(sidebarMenus.sortOrder), asc(sidebarMenus.id));

    return rows.map((row) => ({
      menu: row.menu,
      roleAccessIds: [roleAccessId],
    }));
  }

  async findById(id: number): Promise<SidebarMenuWithRoles | null> {
    const [menu] = await db
      .select()
      .from(sidebarMenus)
      .where(eq(sidebarMenus.id, id))
      .limit(1);

    if (!menu) return null;

    const accesses = await db
      .select()
      .from(roleMenuAccesses)
      .where(
        and(
          eq(roleMenuAccesses.sidebarMenuId, id),
          eq(roleMenuAccesses.canView, true),
        ),
      );

    return {
      menu,
      roleAccessIds: accesses.map((a) => a.roleAccessId),
    };
  }

  async create(input: CreateSidebarMenuInput): Promise<SidebarMenuWithRoles> {
    const createdId = await db.transaction(async (tx) => {
      const [inserted] = await tx.insert(sidebarMenus).values({
        parentId: input.parentId ?? null,
        title: input.title,
        path: input.path ?? null,
        icon: input.icon ?? null,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      });

      const menuId = Number(inserted.insertId);
      const uniqueRoleIds = Array.from(new Set(input.roleAccessIds ?? []));

      if (uniqueRoleIds.length > 0) {
        await tx.insert(roleMenuAccesses).values(
          uniqueRoleIds.map((roleAccessId) => ({
            roleAccessId,
            sidebarMenuId: menuId,
            canView: true,
          })),
        );
      }

      return menuId;
    });

    const created = await this.findById(createdId);
    return created!;
  }

  async update(
    id: number,
    input: UpdateSidebarMenuInput,
  ): Promise<SidebarMenuWithRoles | null> {
    await db.transaction(async (tx) => {
      const updatePayload: Partial<typeof sidebarMenus.$inferInsert> = {};

      if (input.parentId !== undefined) updatePayload.parentId = input.parentId;
      if (input.title !== undefined) updatePayload.title = input.title;
      if (input.path !== undefined) updatePayload.path = input.path;
      if (input.icon !== undefined) updatePayload.icon = input.icon;
      if (input.sortOrder !== undefined)
        updatePayload.sortOrder = input.sortOrder;
      if (input.isActive !== undefined) updatePayload.isActive = input.isActive;

      if (Object.keys(updatePayload).length > 0) {
        await tx
          .update(sidebarMenus)
          .set(updatePayload)
          .where(eq(sidebarMenus.id, id));
      }

      if (input.roleAccessIds !== undefined) {
        await tx
          .delete(roleMenuAccesses)
          .where(eq(roleMenuAccesses.sidebarMenuId, id));

        const uniqueRoleIds = Array.from(new Set(input.roleAccessIds));
        if (uniqueRoleIds.length > 0) {
          await tx.insert(roleMenuAccesses).values(
            uniqueRoleIds.map((roleAccessId) => ({
              roleAccessId,
              sidebarMenuId: id,
              canView: true,
            })),
          );
        }
      }
    });

    return this.findById(id);
  }

  async delete(id: number): Promise<void> {
    await db.delete(sidebarMenus).where(eq(sidebarMenus.id, id));
  }

  async reorder(items: ReorderSidebarMenuItemInput[]): Promise<void> {
    await db.transaction(async (tx) => {
      for (const item of items) {
        const updatePayload: Partial<typeof sidebarMenus.$inferInsert> = {
          sortOrder: item.sortOrder,
        };
        if (item.parentId !== undefined) {
          updatePayload.parentId = item.parentId;
        }
        await tx
          .update(sidebarMenus)
          .set(updatePayload)
          .where(eq(sidebarMenus.id, item.id));
      }
    });
  }
}
