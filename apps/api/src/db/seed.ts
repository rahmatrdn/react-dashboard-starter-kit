import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { RoleAccess } from '@/common/enums/role';
import { UserStatus } from '@/common/enums/user-status';
import {
  account,
  db,
  roleAccesses,
  roleMenuAccesses,
  sidebarMenus,
  user,
} from '@/db';

const DEFAULT_ROLES = [
  {
    id: RoleAccess.SUPER_ADMIN,
    name: 'Super Admin',
    description: 'Full access to all system resources and user management',
  },
  {
    id: RoleAccess.ADMIN,
    name: 'Admin',
    description: 'Manage users and workspace operations',
  },
  {
    id: RoleAccess.USER,
    name: 'User',
    description: 'Standard workspace member',
  },
];

const DEFAULT_USERS = [
  {
    name: 'Super Admin',
    email: 'admin@admin.com',
    password: 'admin',
    roleAccess: RoleAccess.SUPER_ADMIN,
    status: UserStatus.ACTIVE,
  },
];

interface SeedSidebarMenuItem {
  key: string;
  title: string;
  path: string | null;
  icon: string | null;
  sortOrder: number;
  roles: number[];
  children?: SeedSidebarMenuItem[];
}

const DEFAULT_SIDEBAR_MENUS: SeedSidebarMenuItem[] = [
  {
    key: 'dashboard',
    title: 'Dashboard',
    path: '/',
    icon: 'DashboardSquare01Icon',
    sortOrder: 1,
    roles: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN, RoleAccess.USER],
  },
  {
    key: 'users',
    title: 'Users',
    path: null,
    icon: 'UserMultipleIcon',
    sortOrder: 2,
    roles: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
    children: [
      {
        key: 'users-list',
        title: 'List',
        path: '/users',
        icon: null,
        sortOrder: 1,
        roles: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
      },
      {
        key: 'users-roles',
        title: 'Role Access',
        path: '/users/roles',
        icon: null,
        sortOrder: 2,
        roles: [RoleAccess.SUPER_ADMIN],
      },
    ],
  },
  {
    key: 'sidebar-menus',
    title: 'Sidebar Management',
    path: '/sidebar-menus',
    icon: 'Menu01Icon',
    sortOrder: 3,
    roles: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN],
  },
];

async function ensureSidebarMenu(
  item: SeedSidebarMenuItem,
  parentId: number | null,
): Promise<number> {
  const existing = await db
    .select()
    .from(sidebarMenus)
    .where(
      and(
        parentId === null
          ? isNull(sidebarMenus.parentId)
          : eq(sidebarMenus.parentId, parentId),
        eq(sidebarMenus.title, item.title),
      ),
    )
    .limit(1);

  let menuId = existing[0]?.id;

  if (!menuId) {
    const [inserted] = await db.insert(sidebarMenus).values({
      parentId,
      title: item.title,
      path: item.path,
      icon: item.icon,
      sortOrder: item.sortOrder,
      isActive: true,
    });
    menuId = inserted.insertId;
  }

  for (const roleAccessId of item.roles) {
    const existingAccess = await db
      .select()
      .from(roleMenuAccesses)
      .where(
        and(
          eq(roleMenuAccesses.roleAccessId, roleAccessId),
          eq(roleMenuAccesses.sidebarMenuId, menuId),
        ),
      )
      .limit(1);

    if (existingAccess.length === 0) {
      await db.insert(roleMenuAccesses).values({
        roleAccessId,
        sidebarMenuId: menuId,
        canView: true,
      });
    }
  }

  if (item.children) {
    for (const child of item.children) {
      await ensureSidebarMenu(child, menuId);
    }
  }

  return menuId;
}

async function seed() {
  for (const role of DEFAULT_ROLES) {
    const existing = await db
      .select()
      .from(roleAccesses)
      .where(eq(roleAccesses.id, role.id))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(roleAccesses).values(role);
    }
  }

  for (const item of DEFAULT_USERS) {
    const existingUser = await db
      .select()
      .from(user)
      .where(eq(user.email, item.email))
      .limit(1);

    const userId = existingUser[0]?.id ?? randomUUID();

    if (existingUser.length === 0) {
      await db.insert(user).values({
        id: userId,
        name: item.name,
        email: item.email,
        emailVerified: true,
        roleAccess: item.roleAccess,
        status: item.status,
      });
    }

    const existingAccount = await db
      .select()
      .from(account)
      .where(
        and(eq(account.userId, userId), eq(account.providerId, 'credential')),
      )
      .limit(1);

    if (existingAccount.length === 0) {
      const hashedPassword = await hashPassword(item.password);
      await db.insert(account).values({
        id: randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: hashedPassword,
      });
    }
  }

  for (const menu of DEFAULT_SIDEBAR_MENUS) {
    await ensureSidebarMenu(menu, null);
  }

  console.log(
    'Seed completed: roles, users, Better Auth accounts, and sidebar menus ready.',
  );
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
