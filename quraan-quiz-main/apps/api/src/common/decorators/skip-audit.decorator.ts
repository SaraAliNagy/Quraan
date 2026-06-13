import { SetMetadata } from '@nestjs/common';

/**
 * @SkipAudit() Decorator
 *
 * Marks a route to be excluded from automatic audit logging
 * by the AuditInterceptor.
 *
 * WHY THIS EXISTS:
 * The AuditInterceptor automatically logs all mutating requests
 * (POST, PUT, PATCH, DELETE) as a safety net. But some mutations
 * don't need audit logging:
 * - Login/refresh (already logged explicitly by AuthService)
 * - Health checks that use POST
 * - Internal/technical endpoints
 *
 * @SkipAudit() is the opt-out. Like @Public() for auth, it uses
 * metadata that the interceptor checks via Reflector.
 *
 * USAGE:
 * ```typescript
 * @SkipAudit()
 * @Post('login')
 * async login() { ... }
 *
 * // Can also be applied at the controller level:
 * @SkipAudit()
 * @Controller('health')
 * export class HealthController { ... }
 * ```
 *
 * NOTE: @SkipAudit() only affects the AUTOMATIC interceptor logging.
 * Explicit calls to `auditLogService.log()` in your services are
 * not affected — those always execute.
 */
export const SKIP_AUDIT_KEY = 'skipAudit';
export const SkipAudit = () => SetMetadata(SKIP_AUDIT_KEY, true);