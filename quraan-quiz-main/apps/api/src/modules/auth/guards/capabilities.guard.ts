import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MaybeAuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { CAPABILITIES_KEY } from '../decorators/capabilities.decorator';
import { RequestContextService } from '@/common/context/request-context.service';
import { ErrorCode } from '@/common/constants/error-codes.constant';

/**
 * CapabilitiesGuard
 *
 * Checks if the authenticated user has the required capabilities
 * (permissions) to access a route.
 *
 * APPLIED GLOBALLY in app.module.ts via APP_GUARD:
 * ```typescript
 * providers: [
 *   { provide: APP_GUARD, useClass: AuthGuard },         // Runs first
 *   { provide: APP_GUARD, useClass: CapabilitiesGuard },  // Runs second
 * ]
 * ```
 *
 * EXECUTION ORDER:
 * AuthGuard runs first (verifies JWT, attaches user to request).
 * CapabilitiesGuard runs second (checks user's capabilities against route requirements).
 * If no @Capabilities() decorator is present, the guard passes (no restrictions beyond auth).
 *
 * AUTHORIZATION LOGIC:
 * Uses OR logic — the user needs at least ONE of the required capabilities.
 * This is the most common pattern:
 *   @Capabilities('order.read', 'order.admin')
 *   → user with 'order.read' can access, user with 'order.admin' can access
 *
 * WHY NOT AND LOGIC:
 * AND logic ("user must have ALL listed capabilities") is rarely needed
 * and can be composed by applying the guard multiple times or by having
 * more specific capability names. If your project needs AND logic,
 * create a separate @RequireAllCapabilities() decorator.
 *
 * USAGE:
 * ```typescript
 * // Route requires one of these capabilities
 * @Capabilities('user.create')
 * @Post()
 * create() { ... }
 *
 * // No decorator = no capability check (only auth required)
 * @Get('profile')
 * getProfile() { ... }
 *
 * // Public routes bypass both guards
 * @Public()
 * @Get('health')
 * health() { ... }
 * ```
 */
@Injectable()
export class CapabilitiesGuard implements CanActivate {
  private readonly logger = new Logger(CapabilitiesGuard.name);

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Get required capabilities from the @Capabilities() decorator
    const requiredCapabilities = this.reflector.getAllAndOverride<string[]>(
      CAPABILITIES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No @Capabilities() decorator = no capability restriction
    // (the route is still auth-protected by AuthGuard)
    if (!requiredCapabilities || requiredCapabilities.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<MaybeAuthenticatedRequest>();
    const user = request.user;

    // This shouldn't happen if AuthGuard runs first, but defensive check
    if (!user) {
      throw new ForbiddenException({
        errorCode: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'errors.authorization.noCapabilities',
      });
    }

    const capabilities = user.role?.capabilities ?? [];
    if (capabilities.includes('super')) {
      return true;
    }

    // OR logic: user needs at least one of the required capabilities
    const hasCapability = requiredCapabilities.some((required) =>
      capabilities.includes(required),
    );

    if (!hasCapability) {
      this.logger.warn(
        `Access denied: user ${user.sub} lacks capabilities [${requiredCapabilities.join(', ')}]`,
        `[${RequestContextService.getRequestId()}]`,
      );
      throw new ForbiddenException({
        errorCode: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'errors.authorization.insufficientPermissions',
      });
    }

    return true;
  }
}
