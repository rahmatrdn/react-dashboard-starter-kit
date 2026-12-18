# AGENTS.md — Project Development Standards

This document is automatically read by Antigravity and other AI agents. All new code and modifications must follow these standards.

## 1. Monorepo & Shared Types (`@workspace/shared`)
- **Single Source of Truth**: All API types (`ApiResponse`, `PaginationMeta`, `PaginatedResponse`, `ValidationErrorItem`, `*Dto`) and constants (`RoleAccess`, `UserStatus`) must live in `packages/shared/src/`. Never duplicate types between `apps/api` and `apps/web`.
- **No TypeScript `enum`**: `apps/web` enables `erasableSyntaxOnly`. Always use `as const` + union types:
  ```ts
  export const UserStatus = { ACTIVE: 1, SUSPENDED: 2, INACTIVE: 3 } as const;
  export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];
  ```

## 2. Backend (`apps/api`)
- **Layering**: `Handler` (`src/internal/http/handler/`) → `UseCase` (`src/internal/usecase/`) → `Repository` (`src/internal/repository/mysql/`).
- **Auth (Better Auth + Drizzle MySQL)**:
  - Server config in `src/lib/auth.ts`, mounted at `/api/auth/*` in `src/server.ts`.
  - Middleware `authPlugin` (`src/common/middleware/auth.ts`) verifies sessions via `auth.api.getSession({ headers })`.
  - Password hashing must use `hashPassword` from `better-auth/crypto` (including in `src/db/seed.ts`).
  - Seed (`src/db/seed.ts`) must be idempotent for `role_accesses`, `user`, and `account` (`providerId: "credential"`).
- **Elysia Route Params**: Do not attach `params: t.Object({ id: t.Numeric() })` directly to route schemas (triggers `prepareDefaultInput` errors in `Bun.serve`). Validate `params.id` via a helper in the handler and throw `BadRequestError`.
- **Validation**: Request validation is handled on the backend via Elysia TypeBox schemas (`errorHandlerPlugin` returns `400` with `ValidationErrorItem[]`). Do not duplicate validation schemas on the frontend.

## 3. Frontend (`apps/web`)
- **Feature-Sliced Architecture (`src/features/<domain>/`)**:
  - `api.ts`: **pure fetch layer** using `apiFetch` (`src/lib/api-client.ts`) + types from `@workspace/shared`. Never import React hooks in `api.ts`.
  - `queries.ts`: **TanStack Query hooks** (`use*Query`, `use*Mutation`) with a query key factory and `invalidateQueries` in `onSuccess`.
  - `components/`: split CRUD components into `<domain>-view.tsx` (orchestrator), `<domain>-filters.tsx`, `<domain>-table.tsx`, and `<domain>-form-modal.tsx`.
  - **Form Validation**: Submit directly to the API with `<form noValidate>` and render `ApiError.fieldErrors` (`src/lib/api-client.ts`) inline per field.
- **Global Components (`src/components/`)**: `dashboard-layout.tsx`, `theme-provider.tsx`, `confirm-delete-dialog.tsx` (required for all destructive delete confirmations).
- **Auth Client (`src/lib/auth-client.ts`)**:
  - Use `better-auth/react`.
  - After `signIn.email()` succeeds, call `await getSession({ query: { disableCookieCache: true } })` before `navigate()`.
  - On `signOut()`, call `queryClient.clear()`.

## 4. Mandatory Verification
After completing changes, run from the repository root:
```bash
bun run typecheck && bun run build
```

## 5. Database Migrations & Seed
**AI agents must NOT run database migrations or seed scripts automatically.** If schema or seed changes are made in `apps/api`, inform the user to run the commands manually:
```bash
cd apps/api && bunx drizzle-kit push && bun run db:seed
```
