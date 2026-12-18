import { user } from './auth-schema';

export * from './auth-schema';
export * from './role-schema';
export * from './sidebar-menu-schema';

export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
