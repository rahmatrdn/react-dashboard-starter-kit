import { relations } from 'drizzle-orm';
import { int, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { user } from './auth-schema';

export * from './auth-schema';

export const roleAccesses = mysqlTable('role_accesses', {
  // Unique role access identifier (primary key: 1: Super Admin, 2: Admin, 3: User)
  id: int('id').primaryKey().autoincrement(),

  // Role name (e.g., Super Admin, Admin, User)
  name: varchar('name', { length: 100 }).notNull().unique(),

  // Optional description of the role's permissions
  description: varchar('description', { length: 255 }),

  // Record creation timestamp
  createdAt: timestamp('created_at').defaultNow().notNull(),

  // Record last update timestamp
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const roleAccessesRelations = relations(roleAccesses, ({ many }) => ({
  users: many(user),
}));

export type RoleAccessRecord = typeof roleAccesses.$inferSelect;
export type NewRoleAccessRecord = typeof roleAccesses.$inferInsert;
export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
