import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { configuration, validationSchema } from './config';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './database/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { AuthGuard } from './modules/auth/guards/auth.guard';
import { CapabilitiesGuard } from './modules/auth/guards/capabilities.guard';
import { AuditLogModule } from './modules/audit-log/audit-log.module';
import { CapabilitiesModule } from './modules/capabilities/capabilities.module';
import { QuestionTypesModule } from './modules/question-types';
import { QuestionsModule } from './modules/questions';
import { QuizAttemptsModule } from './modules/quiz-attempts';
import { RolesModule } from './modules/roles/roles.module';
import { SettingsModule } from './modules/settings';
import { UsersModule } from './modules/users/users.module';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { RequestContextMiddleware } from './common/context/request-context.middleware';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { TrackingModule } from './modules/tracking/tracking.module';
import { GroupsModule } from './modules/groups';
import { GroupOwnerApplicationsModule } from './modules/group-owner-applications';
import { AppController } from './app.controller';

/**
 * AppModule
 *
 * The root module that wires all template infrastructure together.
 *
 * MODULE IMPORT ORDER (intentional):
 * 1. ConfigModule — must be first, everything else depends on config
 * 2. ThrottlerModule — rate limiting, before data layer (fail fast)
 * 3. DatabaseModule + RedisModule — data layer, needed by all modules
 * 4. AuditLogModule — cross-cutting, needed by interceptor and modules
 * 5. AuthModule — authentication, needed by guards
 * 6. (Project-specific modules go here)
 *
 * GLOBAL GUARD ORDER:
 *   ThrottlerGuard → AuthGuard → CapabilitiesGuard
 *
 *   1. ThrottlerGuard runs FIRST: rejects excessive requests before
 *      any auth processing. This prevents rate-limited requests from
 *      wasting JWT verification CPU time.
 *   2. AuthGuard: validates JWT, attaches user to request.
 *   3. CapabilitiesGuard: checks user permissions.
 *
 * HOW TO ADD PROJECT-SPECIFIC MODULES:
 * ```typescript
 * @Module({
 *   imports: [
 *     // ... template infrastructure (keep as-is) ...
 *
 *     // Project modules
 *     OrdersModule,
 *     ProductsModule,
 *     CustomersModule,
 *   ],
 * })
 * export class AppModule implements NestModule { ... }
 * ```
 *
 * RATE LIMITING:
 * Default: 60 requests per 60 seconds (from config).
 * Override per-route:
 * ```typescript
 * @Throttle({ default: { limit: 5, ttl: 60000 } })
 * @Post('login')
 * async login() { ... }
 * ```
 * Skip for a route:
 * ```typescript
 * @SkipThrottle()
 * @Get('health')
 * async health() { ... }
 * ```
 */
@Module({
  imports: [
    // ── Configuration (must be first) ──────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
      validationOptions: {
        abortEarly: false,
        allowUnknown: true,
      },
    }),

    // ── Rate Limiting ──────────────────────────────────────────────
    // ThrottlerModule.forRootAsync reads TTL and limit from config.
    // ttl is in SECONDS in our config but ThrottlerModule expects
    // MILLISECONDS, so we convert here.
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const ttlSeconds = configService.getOrThrow<number>('throttle.ttl');
        const limit = configService.getOrThrow<number>('throttle.limit');

        return {
          throttlers: [
            {
              ttl: ttlSeconds * 1000,
              limit,
            },
          ],
        };
      },
      inject: [ConfigService],
    }),

    // ── Data Layer ─────────────────────────────────────────────────
    DatabaseModule,
    RedisModule,

    // ── Cross-Cutting Concerns ─────────────────────────────────────
    AuditLogModule,

    // ── Authentication ─────────────────────────────────────────────
    AuthModule,
    CapabilitiesModule,
    RolesModule,
    QuestionTypesModule,
    QuestionsModule,
    QuizAttemptsModule,
    SettingsModule,
    UsersModule,

    // ── Project Modules (add below this line) ──────────────────────
    AnalyticsModule,
    TrackingModule,
    GroupsModule,
    GroupOwnerApplicationsModule,
  ],

  controllers: [AppController],

  providers: [
    // ── Global Guards (order matters!) ─────────────────────────────
    // ThrottlerGuard runs first: rate limit before auth processing
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // AuthGuard: validates JWT, attaches user to request
    { provide: APP_GUARD, useClass: AuthGuard },
    // CapabilitiesGuard: checks user permissions
    { provide: APP_GUARD, useClass: CapabilitiesGuard },

    // ── Global Interceptors ────────────────────────────────────────
    // AuditInterceptor needs DI (AuditLogService), registered via APP_INTERCEPTOR
    // LoggingInterceptor has no DI needs, registered in main.ts
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule implements NestModule {
  /**
   * Apply middleware to all routes.
   *
   * RequestContextMiddleware runs BEFORE guards and interceptors.
   * This ensures the correlation ID and request context are available
   * everywhere in the request lifecycle.
   */
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
