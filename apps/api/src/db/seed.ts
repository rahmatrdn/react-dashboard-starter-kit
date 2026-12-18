import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { and, eq } from 'drizzle-orm';
import { RoleAccess } from '@/common/enums/role';
import { UserStatus } from '@/common/enums/user-status';
import { account, db, roleAccesses, user } from '@/db';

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

  console.log('Seed completed: roles, users, and Better Auth accounts ready.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
