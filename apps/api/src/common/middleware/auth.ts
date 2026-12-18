import { Elysia } from 'elysia';
import { ForbiddenError, UnauthorizedError } from '@/common/errors/app-error';
import { auth } from '@/lib/auth';

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role_access: number;
  status: number;
}

export const authPlugin = new Elysia({ name: 'auth-plugin' })
  .derive({ as: 'scoped' }, async ({ request }) => {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return { currentUser: null as AuthSessionUser | null };
    }

    return {
      currentUser: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role_access: Number((session.user as { roleAccess?: number }).roleAccess ?? 3),
        status: Number((session.user as { status?: number }).status ?? 1),
      } satisfies AuthSessionUser,
    };
  })
  .macro({
    isAuth: (enabled: boolean) => ({
      async beforeHandle({ currentUser }) {
        if (!enabled) return;

        if (!currentUser) {
          throw new UnauthorizedError('Authentication required');
        }
      },
    }),
    hasRole: (roles: number[]) => ({
      async beforeHandle({ currentUser }) {
        if (!currentUser) {
          throw new UnauthorizedError('Authentication required');
        }

        if (!roles.includes(currentUser.role_access)) {
          throw new ForbiddenError(
            'You do not have permission to perform this action',
          );
        }
      },
    }),
  });
