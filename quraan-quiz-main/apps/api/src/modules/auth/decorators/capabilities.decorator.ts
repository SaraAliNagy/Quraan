import { SetMetadata } from '@nestjs/common';

/**
 * @Capabilities() Decorator
 *
 * Declares the permissions required to access a route.
 * Used by CapabilitiesGuard to perform authorization checks.
 *
 * WHY DECORATOR-BASED (not a static registry):
 * The previous approach used a PermissionsRegistry object that mapped
 * controller class names to handler names to required permissions.
 * That approach has three problems:
 *
 * 1. MINIFICATION RISK: Production builds can mangle class names,
 *    causing `context.getClass().name` to return unexpected values.
 *
 * 2. RENAME FRAGILITY: Renaming a controller or method silently breaks
 *    permissions — no compile-time error, no runtime error, just a
 *    security hole where the route becomes unprotected.
 *
 * 3. SEPARATION: Permissions are defined far from the route they protect,
 *    making it hard to audit "what does this endpoint require?"
 *
 * With decorator-based permissions:
 * - Permissions are co-located with the route (easy to audit)
 * - No dependency on class/method names
 * - TypeScript catches typos in decorator arguments at compile time
 * - The guard reads metadata via Reflector (NestJS standard pattern)
 *
 * USAGE:
 * ```typescript
 * @Capabilities('order.create')
 * @Post()
 * create(@Body() dto: CreateOrderDto) { ... }
 *
 * // Multiple capabilities (user must have at least ONE):
 * @Capabilities('order.read', 'order.admin')
 * @Get()
 * findAll() { ... }
 * ```
 *
 * AUTHORIZATION LOGIC:
 * The user's JWT contains their capabilities array. The guard checks
 * if the user has at least ONE of the required capabilities (OR logic).
 * If you need ALL capabilities (AND logic), apply multiple decorators
 * or adjust the guard.
 */
export const CAPABILITIES_KEY = 'capabilities';
export const Capabilities = (...capabilities: string[]) =>
  SetMetadata(CAPABILITIES_KEY, capabilities);
