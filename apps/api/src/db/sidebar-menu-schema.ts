import { relations } from 'drizzle-orm';
import {
  type AnyMySqlColumn,
  boolean,
  int,
  mysqlTable,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { roleAccesses } from './role-schema';

export const sidebarMenus = mysqlTable('sidebar_menus', {
  id: int('id').primaryKey().autoincrement(),

  // Optional parent menu ID for nested submenu items
  parentId: int('parent_id').references((): AnyMySqlColumn => sidebarMenus.id, {
    onDelete: 'cascade',
  }),

  // Display title in the sidebar
  title: varchar('title', { length: 100 }).notNull(),

  // Route path (nullable for parent group menus that only contain submenus)
  path: varchar('path', { length: 255 }),

  // Icon identifier (e.g., Hugeicons icon name)
  icon: varchar('icon', { length: 100 }),

  // Display order within the same parent level
  sortOrder: int('sort_order').notNull().default(0),

  // Whether the menu item is active/visible
  isActive: boolean('is_active').notNull().default(true),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const roleMenuAccesses = mysqlTable(
  'role_menu_accesses',
  {
    id: int('id').primaryKey().autoincrement(),

    roleAccessId: int('role_access_id')
      .notNull()
      .references(() => roleAccesses.id, { onDelete: 'cascade' }),

    sidebarMenuId: int('sidebar_menu_id')
      .notNull()
      .references(() => sidebarMenus.id, { onDelete: 'cascade' }),

    canView: boolean('can_view').notNull().default(true),

    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    uniqueIndex('role_menu_accesses_role_menu_idx').on(
      table.roleAccessId,
      table.sidebarMenuId,
    ),
  ],
);

export const sidebarMenusRelations = relations(
  sidebarMenus,
  ({ one, many }) => ({
    parent: one(sidebarMenus, {
      fields: [sidebarMenus.parentId],
      references: [sidebarMenus.id],
      relationName: 'sidebar_menu_hierarchy',
    }),
    children: many(sidebarMenus, {
      relationName: 'sidebar_menu_hierarchy',
    }),
    roleMenuAccesses: many(roleMenuAccesses),
  }),
);

export const roleMenuAccessesRelations = relations(
  roleMenuAccesses,
  ({ one }) => ({
    roleAccess: one(roleAccesses, {
      fields: [roleMenuAccesses.roleAccessId],
      references: [roleAccesses.id],
    }),
    sidebarMenu: one(sidebarMenus, {
      fields: [roleMenuAccesses.sidebarMenuId],
      references: [sidebarMenus.id],
    }),
  }),
);

export type SidebarMenuRecord = typeof sidebarMenus.$inferSelect;
export type NewSidebarMenuRecord = typeof sidebarMenus.$inferInsert;
export type RoleMenuAccessRecord = typeof roleMenuAccesses.$inferSelect;
export type NewRoleMenuAccessRecord = typeof roleMenuAccesses.$inferInsert;
