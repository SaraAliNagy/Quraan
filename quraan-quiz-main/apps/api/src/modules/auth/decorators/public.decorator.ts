import { SetMetadata } from '@nestjs/common';

/**
 * @Public() Decorator
 *
 * Marks a route as publicly accessible — no JWT authentication required.
 *
 * WHY THIS EXISTS:
 * The AuthGuard is applied GLOBALLY (in app.module.ts), which means every
 * route is protected by default. This is the safe default — you can't
 * accidentally expose an endpoint by forgetting to add a guard.
 *
 * @Public() is the explicit opt-out. When the AuthGuard sees this metadata,
 * it skips JWT verification and lets the request through.
 *
 * USAGE:
 * ```typescript
 * @Public()
 * @Post('login')
 * async login(@Body() dto: LoginDto) { ... }
 *
 * // Can also be applied at the controller level (all routes become public):
 * @Public()
 * @Controller('health')
 * export class HealthController { ... }
 * ```
 *
 * WHAT SHOULD BE PUBLIC:
 * - Login / register endpoints
 * - Health check
 * - Public API endpoints (documentation, webhooks)
 *
 * WHAT SHOULD NOT BE PUBLIC:
 * - Anything else. When in doubt, keep it protected.
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
