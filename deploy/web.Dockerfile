# Build from repository root:
# docker build -f deploy/web.Dockerfile -t react-dashboard-web .
# Optional build arg: --build-arg VITE_API_URL=https://api.example.com

FROM oven/bun:1.4.3-alpine AS deps
WORKDIR /app

COPY package.json bun.lock turbo.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/shared/package.json ./packages/shared/package.json
COPY packages/ui/package.json ./packages/ui/package.json

RUN bun install --frozen-lockfile

FROM deps AS builder
WORKDIR /app

ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}

COPY tsconfig.json ./
COPY packages/shared ./packages/shared
COPY packages/ui ./packages/ui
COPY apps/web ./apps/web

RUN bun run --filter web build

FROM oven/bun:1.4.3-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --chown=bun:bun deploy/web-server.ts ./server.ts
COPY --from=builder --chown=bun:bun /app/apps/web/dist ./dist

USER bun
EXPOSE 3000

CMD ["bun", "run", "server.ts"]
