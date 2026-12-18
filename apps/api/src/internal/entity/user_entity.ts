import { type Static, t } from 'elysia';

export const CreateUserSchema = t.Object({
  name: t.String({
    minLength: 2,
    maxLength: 255,
    description: 'Full name of the user',
    examples: ['John Doe'],
    error: 'Name must be between 2 and 255 characters',
  }),
  email: t.String({
    format: 'email',
    description: 'Unique email address for authentication',
    examples: ['john.doe@example.com'],
    error: 'Valid email address is required',
  }),
  password: t.Optional(
    t.String({
      minLength: 6,
      maxLength: 100,
      description:
        'Plaintext password (optional; defaults to DEFAULT_USER_PASSWORD env if omitted)',
      examples: ['secret123'],
      error: 'Password must be at least 6 characters long',
    }),
  ),
  role_access: t.Optional(
    t.Number({
      minimum: 1,
      default: 3,
      description: 'Access role ID (e.g. 1: Super Admin, 2: Admin, 3: User)',
      examples: [3],
      error: 'Role access must be a valid positive role ID',
    }),
  ),
  status: t.Optional(
    t.Number({
      minimum: 1,
      maximum: 3,
      default: 1,
      description: 'Account status (1: Active, 2: Suspended, 3: Inactive)',
      examples: [1],
      error: 'Status must be 1 (Active), 2 (Suspended), or 3 (Inactive)',
    }),
  ),
});

export type CreateUserEntity = Static<typeof CreateUserSchema>;

export const UpdateUserSchema = t.Partial(
  t.Object({
    name: t.String({
      minLength: 2,
      maxLength: 255,
      description: 'Full name of the user',
      examples: ['John Doe Updated'],
      error: 'Name must be between 2 and 255 characters',
    }),
    email: t.String({
      format: 'email',
      description: 'Unique email address for authentication',
      examples: ['john.updated@example.com'],
      error: 'Valid email address is required',
    }),
    password: t.String({
      minLength: 6,
      maxLength: 100,
      description: 'New password (will be hashed)',
      examples: ['newsecret123'],
      error: 'Password must be at least 6 characters long',
    }),
    role_access: t.Number({
      minimum: 1,
      description: 'Access role ID (e.g. 1: Super Admin, 2: Admin, 3: User)',
      examples: [2],
      error: 'Role access must be a valid positive role ID',
    }),
    status: t.Number({
      minimum: 1,
      maximum: 3,
      description: 'Account status (1: Active, 2: Suspended, 3: Inactive)',
      examples: [1],
      error: 'Status must be 1 (Active), 2 (Suspended), or 3 (Inactive)',
    }),
  }),
);

export type UpdateUserEntity = Static<typeof UpdateUserSchema>;

export const GetUsersQuerySchema = t.Object({
  page: t.Optional(
    t.Numeric({
      minimum: 1,
      default: 1,
      description: 'Page number for pagination',
      examples: [1],
    }),
  ),
  limit: t.Optional(
    t.Numeric({
      minimum: 1,
      maximum: 100,
      default: 10,
      description: 'Number of items per page (max: 100)',
      examples: [10],
    }),
  ),
  search: t.Optional(
    t.String({
      description: 'Search keyword for name or email',
      examples: ['john'],
    }),
  ),
  role_access: t.Optional(
    t.Numeric({
      minimum: 1,
      description: 'Filter by role access ID',
      examples: [2],
    }),
  ),
  status: t.Optional(
    t.Numeric({
      minimum: 1,
      maximum: 3,
      description: 'Filter by status (1: Active, 2: Suspended, 3: Inactive)',
      examples: [1],
    }),
  ),
});

export type GetUsersQueryEntity = Static<typeof GetUsersQuerySchema>;

export const GetUserParamsSchema = t.Object({
  id: t.Numeric({
    minimum: 1,
    description: 'Unique user ID primary key',
    examples: [1],
    error: 'User ID must be a positive number',
  }),
});

export type GetUserParamsEntity = Static<typeof GetUserParamsSchema>;

export const UserResponseSchema = t.Object({
  id: t.String({ description: 'User ID', examples: ['uuid'] }),
  name: t.String({ description: 'Full name', examples: ['John Doe'] }),
  email: t.String({
    description: 'Email address',
    examples: ['john.doe@example.com'],
  }),
  email_verified: t.Boolean({ description: 'Email verification status' }),
  role_access: t.Number({ description: 'Role access level', examples: [3] }),
  status: t.Number({ description: 'Account status', examples: [1] }),
  created_at: t.String({ description: 'Record creation ISO timestamp' }),
  updated_at: t.String({ description: 'Record update ISO timestamp' }),
});

export type UserResponseEntity = Static<typeof UserResponseSchema>;
