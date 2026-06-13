/**
 * Auth Module — Barrel Export
 *
 * Usage in app.module.ts:
 * ```typescript
 * import { AuthModule, AuthGuard, CapabilitiesGuard } from '@/modules/auth';
 * import { APP_GUARD } from '@nestjs/core';
 *
 * @Module({
 *   imports: [AuthModule],
 *   providers: [
 *     { provide: APP_GUARD, useClass: AuthGuard },
 *     { provide: APP_GUARD, useClass: CapabilitiesGuard },
 *   ],
 * })
 * export class AppModule {}
 * ```
 *
 * Usage in controllers:
 * ```typescript
 * import { Public, Capabilities } from '@/modules/auth';
 *
 * @Public()
 * @Get('health')
 * health() { ... }
 *
 * @Capabilities('order.create')
 * @Post()
 * create() { ... }
 * ```
 */

// Module
export { AuthModule } from './auth.module';

// Service
export { AuthService } from './auth.service';

// Guards
export { AuthGuard } from './guards/auth.guard';
export { CapabilitiesGuard } from './guards/capabilities.guard';

// Decorators
export { Public, IS_PUBLIC_KEY } from './decorators/public.decorator';
export { Capabilities, CAPABILITIES_KEY } from './decorators/capabilities.decorator';

// Interfaces
export { JwtPayload, JwtPayloadRole } from './interfaces/jwt-payload.interface';
export {
  AuthenticatedRequest,
  MaybeAuthenticatedRequest,
} from './interfaces/authenticated-request.interface';
export {
  AuthenticatedUser,
  RegisterInput,
  TokenResponse,
  IAuthService,
} from './interfaces/auth.interface';

// Schemas
export { Session, SessionDocument, SessionSchema } from './schemas/session.schema';

// DTOs
export { LoginDto } from './dto/login.dto';
export { RegisterDto } from './dto/register.dto';
export { RefreshTokenDto } from './dto/refresh-token.dto';
export { AuthResponseDto } from './dto/auth-response.dto';
