# Template Setup Reference

## Overview

This is a production-ready NestJS backend starter template. It provides all foundational infrastructure so that new projects can begin adding business logic immediately.

**Tech Stack:** TypeScript, Node.js, NestJS, MongoDB (Mongoose), Redis, Swagger

## What's Included

### Configuration (`src/config/`)

Environment-based configuration using `@nestjs/config` with Joi validation. Environment variables are validated at startup — missing or invalid values in production cause immediate failure rather than runtime surprises.

- `configuration.ts` — Namespaced config factory (app, database, redis, jwt, throttle, cors)
- `validation.schema.ts` — Joi schema with environment-aware rules (strict in production, flexible in development)
- `.env.example` — Documented template for all environment variables

Key behaviors:
- JWT secrets enforce minimum 32 characters in production (256-bit NIST recommendation)
- `MONGODB_URI` is a single connection string (not assembled from parts)
- Redis supports both URL (managed services) and individual params (local development)
- `allowUnknown: true` prevents failure on system env vars (PATH, HOME)

### Database (`src/database/`)

- `database.module.ts` — MongoDB connection via Mongoose with connection event logging and NestJS Logger
- `redis.module.ts` — Redis connection via ioredis with URL priority, exponential backoff retry (10 attempts, 5s cap), and graceful shutdown via `OnModuleDestroy`
- Both modules are `@Global()` — available everywhere without explicit imports

### Common (`src/common/`)

Base files used by every module in the project.

**Interfaces & DTOs:**
- `IBaseDocument` — Base interface with soft-delete fields (isDeleted, deletedAt, deletedBy), audit fields (createdBy, modifiedBy), and status
- `BaseDto` — Serialization DTO with `@Exclude()/@Expose()` whitelist pattern
- `BaseQueryOptionsDto` — Pagination, sort, search, and filter parsing
- `BaseResponseDto<T>` — Generic response wrapper with `success()` and `paginated()` factory methods
- `BaseErrorResponseDto` — Error response with errorCode, requestId, and details
- `LocalizationService` + locale dictionaries — Key-based localization (`en`/`ar`) for success and error messages

**Schema:**
- `BaseSchema` — Mongoose schema base with timestamps, soft delete, and JSON transforms. Does NOT extend Document (correct NestJS/Mongoose pattern)

**Filters:**
- `HttpExceptionFilter` — Global exception handler producing standardized error responses with requestId tracing

**Interceptors:**
- `LoggingInterceptor` — Request/response logging with timing and slow request warnings (>1000ms)
- `AuditInterceptor` — Automatic safety-net audit logging for POST/PUT/PATCH/DELETE requests

**Decorators:**
- `FilterParam` — Parses bracket notation query params (`filters[key][0]`)
- `SkipAudit` — Opt-out of automatic audit logging

**Context:**
- `RequestContextService` — AsyncLocalStorage-based request context with correlation ID, userId, language, and audit tracking
- `RequestContextMiddleware` — Generates/reads `x-correlation-id`, resolves `x-language` (`en`/`ar`), wraps request lifecycle, and sets `Content-Language`

**Constants:**
- `ErrorCode` — Centralized error code enum (VALIDATION_ERROR, UNAUTHORIZED, RESOURCE_NOT_FOUND, etc.)
- `AuditAction` — Audit action enum (CREATE, UPDATE, DELETE, LOGIN, LOGOUT, etc.)

### Auth Module (`src/modules/auth/`)

Minimal authentication mechanism — JWT, bcrypt, sessions. Projects extend this with their own user types and business logic.

- **Endpoints:** POST /auth/login, POST /auth/refresh, POST /auth/logout, POST /auth/logout-all, GET /auth/me
- **User Schema:** username, password (bcrypt), userType, capabilities, isActive
- **Session Schema:** tokenHash (SHA-256), userId, expiresAt (TTL auto-cleanup), metadata (IP, userAgent)
- **Guards:** AuthGuard (global JWT validation with `@Public()` opt-out), CapabilitiesGuard (decorator-based `@Capabilities()`)
- **Security:** Refresh token rotation, reuse detection (revokes all sessions on suspicious reuse), separate access/refresh secrets

Extend by overriding `buildAuthenticatedUser()` in the service to include project-specific fields.

### Audit Log Module (`src/modules/audit-log/`)

Append-only audit trail for all mutations in the system.

- **Schema:** entityType, entityId, action, performedBy, requestId, changes (before/after diff), snapshot, metadata
- **Service:** `log()`, `calculateChanges()`, `getEntityHistory()`, `getUserActions()`, `getRequestAuditTrail()`
- **Dual logging:** Explicit service calls for rich logging (diffs, snapshots) + automatic interceptor as safety net
- **Fail-safe:** Never throws — audit failures don't break business operations
- `@Global()` module — inject `AuditLogService` anywhere without importing the module

### Application Shell (`src/`)

- `app.controller.ts` — Health check endpoints (GET /health, /ready, /live) with MongoDB, Redis, and memory checks
- `app.module.ts` — Root module wiring all infrastructure with global guards (ThrottlerGuard → AuthGuard → CapabilitiesGuard) and interceptors
- `main.ts` — Bootstrap with Helmet, CORS (includes `X-Language`), global prefix (/api/v1), ValidationPipe, Swagger (disabled in production by default), and graceful shutdown

## Request Lifecycle

When a request arrives, it flows through these layers in order:

```
Request
  → RequestContextMiddleware (sets correlation ID, wraps in AsyncLocalStorage)
    → ThrottlerGuard (rate limiting — 60 req/60s default)
      → AuthGuard (JWT verification, @Public() check, sets user in context)
        → CapabilitiesGuard (@Capabilities() check, OR logic)
          → LoggingInterceptor (logs incoming request)
            → AuditInterceptor (wraps handler, checks after response)
              → ValidationPipe (validates/transforms DTO)
                → Controller → Service → Repository → MongoDB
              ← ValidationPipe
            ← AuditInterceptor (logs if service didn't already)
          ← LoggingInterceptor (logs response + timing)
        ← CapabilitiesGuard
      ← AuthGuard
    ← ThrottlerGuard
  ← RequestContextMiddleware
Response

On error at any point:
  → HttpExceptionFilter (catches, localizes message by request language, and produces BaseErrorResponseDto with requestId)
```

## Key Architectural Decisions

1. **Safe by default** — every route is authenticated and rate-limited. Opt out explicitly with `@Public()`, `@SkipThrottle()`.
2. **DI components in module, no-DI in main.ts** — guards and interceptors needing injection use `APP_GUARD`/`APP_INTERCEPTOR` in app.module.ts. Stateless components use `useGlobal*()` in main.ts.
3. **Capabilities in JWT** — zero-latency authorization. Trade-off: permission changes take effect on next token refresh (~15min).
4. **Session-based token invalidation** — refresh tokens are hashed and stored. Enables real logout and "logout from all devices."
5. **Dual audit logging** — service for rich detail, interceptor for guaranteed coverage.
6. **Repository pattern** — database access is isolated from business logic. Follow the structure used by the existing modules under `src/modules`.
7. **Key-based localization** — modules emit message keys while response rendering resolves localized text via `x-language` with English fallback.
