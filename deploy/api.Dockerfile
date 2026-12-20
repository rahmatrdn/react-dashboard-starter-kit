# Build from repository root:
# docker build -f deploy/api.Dockerfile -t react-dashboard-api .

FROM oven/bun:1.5.0-alpine AS deps
WORKDIR /app

COPY package.json bun.lock turbo.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/shared/package.json ./packages/shared/package.json
COPY packages/ui/package.json ./packages/ui/package.json

RUN bun install --frozen-lockfile

FROM deps AS builder
WORKDIR /app

COPY tsconfig.json ./
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN bun run --filter api build

FROM oven/bun:1.5.0-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3010

COPY --from=builder --chown=bun:bun /app/apps/api/dist/index.js ./dist/index.js

USER bun
EXPOSE 3010

CMD ["bun", "run", "dist/index.js"]
