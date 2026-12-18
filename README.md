# Redash | React Dashboard Starter Kit

A full-stack TypeScript monorepo starter kit for building modern admin dashboards. Forget about complexity of building auth, tables, and other common features. Focus on building your business logic.

---

## Highlights

- **Full-Stack Type Safety (`@workspace/shared`)** — Single source of truth for API envelopes (`ApiResponse`, `PaginationMeta`), DTOs, and domain constants shared between `apps/api` and `apps/web`.
- **Better Auth + MySQL** — Cookie-based session authentication with `user`, `session`, `account`, and `verification` tables managed by Drizzle ORM.
- **Role-Based Access Control** — Built-in `Super Admin`, `Admin`, and `User` roles with dedicated Role Access CRUD (`/users/roles`) and `Super Admin` protection.
- **Feature-Sliced Frontend** — Clean separation of pure `api.ts` fetchers, TanStack Query hooks (`queries.ts`), and modular CRUD components (`view`, `filters`, `table`, `form-modal`, `ConfirmDeleteDialog`).
- **Modern UI** — Tailwind CSS v4, `@workspace/ui` (shadcn/ui + React Aria), Hugeicons, dark/light theme toggle, and animated collapsible sidebar navigation.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Monorepo** | Bun, Turborepo, TypeScript |
| **Backend (`apps/api`)** | ElysiaJS, Drizzle ORM, MySQL (`mysql2`), Better Auth, Swagger |
| **Frontend (`apps/web`)** | React 19, Vite 8, TanStack Router, TanStack Query, Tailwind CSS v4 |
| **Shared Packages** | `@workspace/shared` (DTOs & constants), `@workspace/ui` (UI primitives) |

---

## Project Structure

```text
├── apps/
│   ├── api/                         # ElysiaJS API (port 3010)
│   │   └── src/
│   │       ├── common/              # Auth middleware & error handling
│   │       ├── db/                  # Drizzle schema, Better Auth tables & seed
│   │       ├── internal/            # Clean Architecture: handler → usecase → repository
│   │       └── lib/auth.ts          # Better Auth server configuration
│   └── web/                         # React + Vite app (port 5173)
│       └── src/
│           ├── components/          # App shell, theme provider, ConfirmDeleteDialog
│           ├── features/            # Feature-sliced domains (auth, dashboard, users, roles)
│           └── lib/                 # apiFetch client, auth-client, query-client
├── packages/
│   ├── shared/                      # @workspace/shared (API types, DTOs, constants)
│   └── ui/                          # @workspace/ui (shared UI components)
└── AGENTS.md                        # AI agent development standards
```

---

## Getting Started

### 1. Prerequisites
- [Bun](https://bun.sh/) (`>= 1.4`)
- MySQL database instance

### 2. Install Dependencies
```bash
bun install
```

### 3. Configure Environment
Copy and configure `apps/api/.env` (see `apps/api/.env.example`):
```env
APP_PORT="3010"
DATABASE_URL="mysql://root:root@localhost:3308/redash_db"
BETTER_AUTH_SECRET="your-32-char-random-secret"
BETTER_AUTH_URL="http://localhost:3010"
```

### 4. Push Database Schema & Seed
```bash
cd apps/api
bunx drizzle-kit push
bun run db:seed
```

### 5. Run Development Servers
From the repository root:
```bash
bun run dev
```

- **Web App**: `http://localhost:5173` (Vite proxies `/api/auth` and `/internal` to `http://localhost:3010`)
- **API Server**: `http://localhost:3010`
- **Swagger Docs**: `http://localhost:3010/swagger`

---

## Default Seeded Account

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@admin.com` | `admin` |

> Change or remove the default credentials before deploying to production.

---

## Available Scripts

Run from the repository root:

```bash
bun run dev        # Start API and Web dev servers concurrently via Turborepo
bun run build      # Build all apps and packages
bun run typecheck  # Run TypeScript typechecking across all 4 workspaces
bun run lint       # Lint all workspaces
bun run format     # Format code with Prettier
```

---

## Development Standards

See [AGENTS.md](./AGENTS.md) for architecture rules, Better Auth conventions, and verification guidelines.

---

## Contributors

| Name | LinkedIn |
| :--- | :--- |
| **Rahmat Ramadhan Putra** | [linkedin.com/in/rahmatrdn](https://www.linkedin.com/in/rahmatrdn/) |
