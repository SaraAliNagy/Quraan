# Type Error Resolution Report

## Context
- Command run: `pnpm run build`
- Initial result: `Found 75 error(s)`
- Final result after fixes: build succeeds with zero TypeScript errors.

## Unique Error Types and Fixes

| Error Type (Unique) | Where It Appeared | How It Was Fixed |
| --- | --- | --- |
| `TS2322: Type 'string \| undefined' is not assignable to type 'string'` | Health/env values, audit `entityId`, and other strict string assignments | Replaced optional config reads with `configService.getOrThrow(...)` and added explicit guards where entity IDs must be present before logging. |
| `TS2322: Throttler options incompatible because 'limit' could be undefined` | `app.module.ts` throttler async factory | Read throttler config using `getOrThrow` and returned strictly typed numeric `ttl`/`limit`. |
| `TS2322: 'Date \| null' -> 'Date \| undefined'` and `'string \| null' -> 'string \| undefined'` | Repository entity mapping | Normalized nullable DB values to optional API fields using `?? undefined` where needed. |
| `TS2532: Object is possibly 'undefined'` | Throttler TTL math | Eliminated optional value by using `getOrThrow<number>('throttle.ttl')` before arithmetic. |
| `TS2564: Property has no initializer and is not definitely assigned` | DTO and schema classes (base DTO/schema, auth DTOs/schemas, audit-log schema, feature DTOs) | Added definite assignment assertions (`!`) for framework-populated class properties. |
| `TS7006: Parameter implicitly has an 'any' type` | MongoDB connection error handler | Added explicit parameter type: `(error: Error) => { ... }`. |
| `TS2702: 'Redis' only refers to a type, but is being used as a namespace` | Redis module options typing | Imported `RedisOptions` directly from `ioredis` and used `Partial<RedisOptions>`. |
| `TS18046: value is of type 'unknown'` | `catch` blocks and `_id` reads | Narrowed caught errors with `instanceof Error`; replaced unknown `_id` usages with typed `doc.id` / `user.id` accessors. |
| `TS2345: Argument of type 'X \| undefined/null' is not assignable` | `app.listen(port)`, repository/service calls, audit change diff | Used `getOrThrow` for required config values; added `getCurrentUserId()` guard; validated `after` document before calling `calculateChanges`. |
| `TS7053: Element implicitly has an 'any' type for request['user']` | Auth controller and auth/capabilities guards | Introduced typed request aliases (`Request & { user?: JwtPayload }`) and switched to `request.user` access. |
| `TS6133: declared but never read` | Unused logger/imports in feature modules | Removed unused `Logger` members and unused imports like `BaseResponseDto`. |
| `TS2554: Expected 4-5 arguments, but got 3` | `PaginatedResponseDto.paginated(...)` usage | Updated callsite to match actual signature: `(data, total, page, pageSize, message)`. |

## Verification
- Re-ran `pnpm run build` after fixes.
- Result: success (`nest build` completed without errors).
