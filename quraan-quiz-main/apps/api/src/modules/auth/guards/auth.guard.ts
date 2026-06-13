import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { MaybeAuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { RequestContextService } from '@/common/context/request-context.service';
import { ErrorCode } from '@/common/constants/error-codes.constant';

/**
 * AuthGuard
 *
 * Global guard that validates JWT access tokens on every request.
 *
 * APPLIED GLOBALLY in app.module.ts via APP_GUARD:
 * ```typescript
 * providers: [{ provide: APP_GUARD, useClass: AuthGuard }]
 * ```
 *
 * This means every route is protected by default. Routes that should
 * be publicly accessible must use the @Public() decorator.
 *
 * WHAT THIS GUARD DOES:
 * 1. Checks for @Public() metadata — if present, skips authentication
 * 2. Extracts the Bearer token from the Authorization header
 * 3. Verifies the JWT signature and expiration
 * 4. Attaches the decoded payload to `request.user`
 * 5. Updates RequestContext with user info (for logging, audit, etc.)
 *
 * WHY NOT Passport.js:
 * Passport adds a layer of abstraction (strategies, serializers) that's
 * useful for multi-provider auth (Google, Facebook, SAML) but overkill
 * for JWT-only authentication. A direct JwtService.verifyAsync() call
 * is simpler, faster, and easier to debug.
 *
 * ERROR HANDLING:
 * - Missing Authorization header → 401 with UNAUTHORIZED code
 * - Malformed Bearer token → 401 with UNAUTHORIZED code
 * - Expired token → 401 with TOKEN_EXPIRED code
 * - Invalid signature → 401 with TOKEN_INVALID code
 *
 * The specific error codes help the client distinguish between
 * "you need to log in" and "your token expired, refresh it."
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if the route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<MaybeAuthenticatedRequest>();
    const token = this.extractTokenFromHeader(request);

    // @Public() means "authentication is OPTIONAL, not forbidden". When a
    // logged-in user hits a public route (e.g. the take-quiz hydrate endpoint
    // that needs to know the viewer to enforce ownership), we still want
    // request.user populated so handlers can branch on it. We attempt to
    // decode any provided token best-effort and silently drop invalid ones —
    // the route stays accessible either way.
    if (isPublic) {
      if (token) {
        try {
          const payload: JwtPayload = await this.jwtService.verifyAsync(token, {
            secret: this.configService.get<string>('jwt.secret'),
            issuer: this.configService.get<string>('jwt.issuer'),
            audience: this.configService.get<string>('jwt.audience'),
          });
          request.user = payload;
          RequestContextService.setUser(payload.sub, payload.role?.slug);
        } catch {
          // Invalid token on a public route — proceed as anonymous.
        }
      }
      return true;
    }

    if (!token) {
      throw new UnauthorizedException({
        errorCode: ErrorCode.UNAUTHORIZED,
        message: 'errors.auth.missingAuthorizationHeader',
      });
    }

    try {
      const payload: JwtPayload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('jwt.secret'),
        issuer: this.configService.get<string>('jwt.issuer'),
        audience: this.configService.get<string>('jwt.audience'),
      });

      // Attach payload to request for downstream access
      request.user = payload;

      // Update RequestContext so services can access user info
      // without injecting @Req() (via RequestContextService.getUserId())
      RequestContextService.setUser(payload.sub, payload.role?.slug);

      return true;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown authentication error';
      this.logger.warn(
        `Authentication failed: ${message}`,
        `[${RequestContextService.getRequestId()}]`,
      );

      // Distinguish between expired and invalid tokens
      // so the client knows whether to refresh or re-login
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        throw new UnauthorizedException({
          errorCode: ErrorCode.TOKEN_EXPIRED,
          message: 'errors.auth.accessTokenExpired',
        });
      }
      throw new UnauthorizedException({
        errorCode: ErrorCode.TOKEN_INVALID,
        message: 'errors.auth.invalidAccessToken',
      });
    }
  }

  /**
   * Extract Bearer token from Authorization header.
   * Returns null if the header is missing or malformed.
   */
  private extractTokenFromHeader(request: Request): string | null {
    const authHeader = request.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.slice(7).trim();
  }
}
