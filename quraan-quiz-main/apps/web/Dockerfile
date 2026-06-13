# ============================================
# STAGE 1: Base image with pnpm
# ============================================
FROM node:20-alpine AS base

RUN corepack enable && corepack prepare pnpm@10.26.0 --activate

WORKDIR /app

# ============================================
# STAGE 2: Install dependencies
# ============================================
FROM base AS deps

COPY pnpm-workspace.yaml ./
COPY package.json pnpm-lock.yaml ./
COPY turbo.json ./

COPY apps/web/package.json ./apps/web/
COPY packages/types/package.json ./packages/types/
COPY packages/ui/package.json ./packages/ui/
COPY packages/i18n/package.json ./packages/i18n/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/api-client/package.json ./packages/api-client/

RUN pnpm install --frozen-lockfile

# Ensure all workspace packages have their dependencies installed
RUN pnpm install --frozen-lockfile --filter=@workspace/eslint-config
RUN pnpm install --frozen-lockfile --filter=@workspace/api-client
RUN pnpm install --frozen-lockfile --filter=@workspace/ui
RUN pnpm install --frozen-lockfile --filter=@workspace/i18n

# ============================================
# STAGE 3: Build the application
# ============================================
FROM base AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /app/packages/types/node_modules ./packages/types/node_modules
COPY --from=deps /app/packages/ui/node_modules ./packages/ui/node_modules
COPY --from=deps /app/packages/i18n/node_modules ./packages/i18n/node_modules
COPY --from=deps /app/packages/eslint-config/node_modules ./packages/eslint-config/node_modules
COPY --from=deps /app/packages/api-client/node_modules ./packages/api-client/node_modules

COPY . .

# Set environment variables for build
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID

# Build workspace dependencies first
RUN pnpm turbo build --filter=@workspace/types
RUN pnpm turbo build --filter=@workspace/ui
RUN pnpm turbo build --filter=@workspace/i18n
RUN pnpm turbo build --filter=@workspace/api-client

# Build Next.js application
RUN pnpm turbo build --filter=web

# ============================================
# STAGE 4: Production image
# ============================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache tzdata
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy necessary files from builder. --chown is required: runtime user
# (nextjs/1001) must be able to mkdir .next/cache and .next/server/app/*.segments
# at runtime for ISR caching and image optimization. Without --chown these
# trees stay root-owned and Next.js logs EACCES on every cacheable response.
COPY --chown=nextjs:nodejs --from=builder /app/apps/web/public ./apps/web/public
COPY --chown=nextjs:nodejs --from=builder /app/apps/web/.next/standalone ./
COPY --chown=nextjs:nodejs --from=builder /app/apps/web/.next/static ./apps/web/.next/static

USER nextjs

EXPOSE 3001

ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

CMD ["node", "apps/web/server.js"]
