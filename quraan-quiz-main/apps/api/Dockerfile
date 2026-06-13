# ============================================
# STAGE 1: Base image with pnpm
# ============================================
FROM node:20-alpine AS base

RUN corepack enable && corepack prepare pnpm@10.26.0 --activate

# Native module build deps (bcrypt) + wget for healthchecks
RUN apk add --no-cache python3 make g++ wget

WORKDIR /app

# ============================================
# STAGE 2: Install all workspace dependencies
# ============================================
FROM base AS deps

COPY pnpm-workspace.yaml ./
COPY package.json pnpm-lock.yaml ./
COPY turbo.json ./

COPY apps/api/package.json ./apps/api/
COPY packages/quran/package.json ./packages/quran/
COPY packages/types/package.json ./packages/types/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/jest-config/package.json ./packages/jest-config/
COPY packages/api-client/package.json ./packages/api-client/
COPY packages/ui/package.json ./packages/ui/
COPY packages/i18n/package.json ./packages/i18n/

RUN pnpm install --frozen-lockfile

# ============================================
# STAGE 3: Build api + its workspace deps
# ============================================
FROM base AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=deps /app/packages ./packages

COPY . .

RUN pnpm turbo build --filter=@workspace/quran
RUN pnpm turbo build --filter=api

# ============================================
# STAGE 4: Production runtime image
# ============================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache wget tini tzdata
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nestjs

# Root-level node_modules (hoisted workspace deps) + workspace packages with built dist
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/packages ./packages
COPY --from=builder --chown=nestjs:nodejs /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json

# API artifacts (dist + per-app node_modules with workspace symlinks + tsconfig for path resolution)
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/tsconfig.json ./apps/api/tsconfig.json

USER nestjs

WORKDIR /app/apps/api

EXPOSE 3000

# tini handles PID 1 signal forwarding so SIGTERM during `docker stop` reaches Node cleanly
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "-r", "tsconfig-paths/register", "dist/main.js"]
