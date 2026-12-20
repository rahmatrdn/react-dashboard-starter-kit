import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getSessionExpiresIn } from '@/config/auth';
import { db } from '@/db';
import * as schema from '@/db/schema';

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3010',
  basePath: '/api/auth',
  secret: process.env.BETTER_AUTH_SECRET,
  session: {
    expiresIn: getSessionExpiresIn(),
  },
  trustedOrigins: [
    'http://localhost:5173',
    process.env.FRONTEND_URL || 'http://localhost:5173',
  ],
  database: drizzleAdapter(db, {
    provider: 'mysql',
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 4,
  },
  user: {
    additionalFields: {
      roleAccess: {
        type: 'number',
        required: false,
        defaultValue: 3,
        fieldName: 'roleAccess',
        input: false,
      },
      status: {
        type: 'number',
        required: false,
        defaultValue: 1,
        fieldName: 'status',
        input: false,
      },
    },
  },
});

export type BetterAuthSession = typeof auth.$Infer.Session;
