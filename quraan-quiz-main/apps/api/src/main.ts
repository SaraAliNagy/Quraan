import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

/**
 * Bootstrap Application
 *
 * This file initializes and configures the NestJS application.
 *
 * REGISTRATION STRATEGY:
 * There are two ways to register global components in NestJS.
 * The choice depends on whether the component needs dependency injection:
 *
 * main.ts (via app.useGlobal*):
 *   - LoggingInterceptor — no DI needed
 *   - HttpExceptionFilter — no DI needed
 *   - ValidationPipe — no DI needed
 *   - Helmet, CORS — Express middleware, no DI
 *
 * app.module.ts (via APP_GUARD / APP_INTERCEPTOR):
 *   - AuthGuard — needs JwtService, ConfigService, Reflector
 *   - CapabilitiesGuard — needs Reflector
 *   - ThrottlerGuard — needs ThrottlerModule config
 *   - AuditInterceptor — needs AuditLogService, Reflector
 *
 * WHY THIS SEPARATION:
 * `app.useGlobalGuards(new SomeGuard())` creates the instance manually,
 * so NestJS can't inject dependencies into it. `APP_GUARD` in a module
 * lets NestJS create the instance via DI, so all constructor dependencies
 * are resolved automatically.
 *
 * ORDER OF EXECUTION:
 * 1. Middleware (RequestContextMiddleware — sets correlation ID)
 * 2. Guards (ThrottlerGuard → AuthGuard → CapabilitiesGuard)
 * 3. Interceptors (LoggingInterceptor → AuditInterceptor)
 * 4. Pipes (ValidationPipe)
 * 5. Route handler
 * 6. Interceptors (response side, reverse order)
 * 7. Filters (HttpExceptionFilter — only on errors)
 */
async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    // Buffer logs until logger is configured
    bufferLogs: true,
  });

  // ── Query Parser ─────────────────────────────────────────────────
  // Express 5's default query parser ('simple') uses Node's querystring
  // module, which keeps `surahNumbers[]=29` as the literal key
  // `'surahNumbers[]'` instead of producing `{ surahNumbers: ['29'] }`.
  // That breaks any array-valued query parameter (the take-quiz filter
  // count and similar list-based filters). 'extended' switches to qs,
  // which parses both repeated-key (`a=1&a=2`) and bracket
  // (`a[]=1&a[]=2`) forms into actual arrays.
  app.getHttpAdapter().getInstance().set('query parser', 'extended');

  // ── Trust Proxy ───────────────────────────────────────────────────
  // Trust the first hop (Nginx) so req.ip returns the real client IP
  // from X-Forwarded-For instead of the Nginx container IP.
  // Required for IP-based country detection on registration/visits.
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  const configService = app.get(ConfigService);

  // ── Security ─────────────────────────────────────────────────────
  // Helmet sets HTTP security headers (X-Frame-Options, X-Content-Type-Options,
  // Strict-Transport-Security, etc.). Uses secure defaults for a backend API.
  // Projects serving HTML pages should customize CSP at the project level.
  app.use(helmet());

  // ── Cookies ──────────────────────────────────────────────────────
  // cookie-parser is required by the quiz-attempts module to track
  // anonymous attempts via the signed `qz_attempt` cookie. Signing
  // reuses the JWT secret to avoid introducing a new secret.
  const cookieSecret = configService.getOrThrow<string>('jwt.secret');
  app.use(cookieParser(cookieSecret));

  // ── CORS ─────────────────────────────────────────────────────────
  // Origins come from config (comma-separated CORS_ORIGINS env var, parsed in Step 2).
  // credentials: true allows cookies and Authorization headers cross-origin.
  // X-Correlation-ID is allowed so clients can pass trace IDs.
  // X-Language is allowed for localized response messages (en/ar).
  app.enableCors({
    origin: configService.getOrThrow<string[]>('cors.origins'),
    credentials: configService.getOrThrow<boolean>('cors.credentials'),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Correlation-ID',
      'X-Language',
    ],
  });

  // ── Global Prefix ────────────────────────────────────────────────
  // All routes are prefixed with /api/v1 (or whatever API_PREFIX + API_VERSION is).
  // Health/ready/live probes are EXCLUDED so orchestrators can hit them at root.
  const apiPrefix = `${configService.getOrThrow<string>('app.apiPrefix')}/${configService.getOrThrow<string>('app.apiVersion')}`;
  app.setGlobalPrefix(apiPrefix, {
    exclude: ['health', 'ready', 'live'],
  });

  // ── Global Pipes ─────────────────────────────────────────────────
  // ValidationPipe validates and transforms incoming request payloads.
  //
  // whitelist: true — strips properties not defined in the DTO.
  //   Prevents clients from injecting unexpected fields (e.g., isAdmin: true).
  //
  // forbidNonWhitelisted: false — doesn't REJECT requests with extra properties,
  //   just strips them. Set to `true` if you want strict validation, but beware:
  //   FilterParam's bracket notation (filters[key][0]) would be rejected because
  //   the ValidationPipe sees them as unknown properties before the decorator
  //   can extract them.
  //
  // transform: true — auto-converts payloads to DTO class instances.
  //   This enables class-transformer decorators (@Transform, @Type) to work.
  //
  // enableImplicitConversion: true — automatically converts types based on
  //   TypeScript metadata (string "5" → number 5 when the DTO declares it as number).
  //
  // validationError.target/value: false — strips the original object and raw
  //   value from validation error responses. Prevents leaking the full request
  //   payload in error messages.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      validationError: {
        target: false,
        value: false,
      },
    }),
  );

  // ── Global Filters ───────────────────────────────────────────────
  // HttpExceptionFilter catches all exceptions and produces a standardized
  // BaseErrorResponseDto with errorCode, requestId, and details.
  app.useGlobalFilters(new HttpExceptionFilter());

  // ── Global Interceptors (no-DI only) ─────────────────────────────
  // Only LoggingInterceptor here. AuditInterceptor is in app.module.ts
  // via APP_INTERCEPTOR because it needs AuditLogService injection.
  app.useGlobalInterceptors(new LoggingInterceptor());

  // ── Swagger / OpenAPI ────────────────────────────────────────────
  // Enabled in development/staging by default, disabled in production.
  // Override with SWAGGER_ENABLED=true to expose docs in production.
  //
  // WHY DISABLE IN PRODUCTION:
  // API documentation reveals endpoint structure, parameter names, and
  // response shapes — useful information for attackers. Only expose it
  // intentionally.
  const env = configService.getOrThrow<string>('app.env');
  const swaggerEnabled =
    env !== 'production' || process.env.SWAGGER_ENABLED === 'true';

  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('API Documentation')
      .setDescription('Backend API documentation — generated from NestJS template')
      .setVersion(configService.getOrThrow<string>('app.apiVersion'))
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token',
        },
        'JWT-auth',
      )
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(`${apiPrefix}/docs`, app, document, {
      swaggerOptions: {
        persistAuthorization: true, // Keep JWT token on page refresh
        tagsSorter: 'alpha',        // Sort API groups alphabetically
        operationsSorter: 'alpha',  // Sort endpoints alphabetically
      },
      customSiteTitle: 'API Documentation',
    });
  }

  // ── Graceful Shutdown ────────────────────────────────────────────
  // enableShutdownHooks() registers SIGTERM/SIGINT handlers that call
  // app.close(), which triggers OnModuleDestroy lifecycle hooks on all
  // modules (e.g., RedisModule closes its connection).
  //
  // DO NOT add manual signal handlers (process.on('SIGTERM', ...)) —
  // that would double-register and cause app.close() to run twice.
  app.enableShutdownHooks();

  // ── Start Server ─────────────────────────────────────────────────
  const port = configService.getOrThrow<number>('app.port');
  await app.listen(port);

  logger.log('─────────────────────────────────────────');
  logger.log(`Environment: ${env}`);
  logger.log(`Server:      http://localhost:${port}`);
  logger.log(`API:         http://localhost:${port}/${apiPrefix}`);
  if (swaggerEnabled) {
    logger.log(`Docs:        http://localhost:${port}/${apiPrefix}/docs`);
  }
  logger.log(`Health:      http://localhost:${port}/health`);
  logger.log('─────────────────────────────────────────');
}

bootstrap();
