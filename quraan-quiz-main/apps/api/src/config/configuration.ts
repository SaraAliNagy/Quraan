/**
 * Centralized Configuration Factory
 *
 * WHY A FUNCTION (not a plain object):
 * NestJS's ConfigModule calls this function at bootstrap time. A function means:
 * - Environment variables are read at startup, not at import time
 * - @nestjs/config can cache the result and provide it via dependency injection
 * - You can add computed/derived values (like building URLs from parts)
 *
 * WHAT BELONGS HERE:
 * Only infrastructure that every project needs: app, database, redis, jwt, cors, throttle.
 * Project-specific configs (payment gateways, third-party APIs, etc.) should be added
 * as separate config namespaces in the project, not here.
 *
 * HOW TO ADD PROJECT-SPECIFIC CONFIG:
 * ```typescript
 * // src/config/stripe.config.ts
 * import { registerAs } from '@nestjs/config';
 *
 * export default registerAs('stripe', () => ({
 *   secretKey: process.env.STRIPE_SECRET_KEY,
 *   webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
 * }));
 * ```
 * Then add it to ConfigModule.forRoot({ load: [configuration, stripeConfig] })
 *
 * HOW TO ACCESS CONFIG IN SERVICES:
 * ```typescript
 * @Injectable()
 * export class SomeService {
 *   constructor(private configService: ConfigService) {}
 *
 *   someMethod() {
 *     const port = this.configService.get<number>('app.port');
 *     const dbUri = this.configService.get<string>('database.uri');
 *     const jwtSecret = this.configService.get<string>('jwt.secret');
 *   }
 * }
 * ```
 */
export default () => ({
  // ── Application ────────────────────────────────────────────────────
  app: {
    port: parseInt(process.env.PORT || '3000', 10),
    env: process.env.NODE_ENV || 'development',
    apiPrefix: process.env.API_PREFIX || 'api',
    apiVersion: process.env.API_VERSION || 'v1',
  },

  // ── MongoDB ────────────────────────────────────────────────────────
  // DECISION: Single URI string, not assembled from parts.
  // The connection string format is a deployment concern — Docker Compose,
  // Kubernetes, or your CI/CD pipeline provides the correct URI.
  // The application just reads it.
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/app_dev',
    options: {
      maxPoolSize: parseInt(process.env.DB_POOL_SIZE || '10', 10),
      serverSelectionTimeoutMS: parseInt(process.env.DB_SERVER_TIMEOUT || '5000', 10),
      socketTimeoutMS: parseInt(process.env.DB_SOCKET_TIMEOUT || '45000', 10),
      retryWrites: true,
      retryReads: true,
    },
  },

  // ── Redis ──────────────────────────────────────────────────────────
  // DECISION: Supports both URL and individual params.
  // URL takes priority when present (managed Redis services like Railway,
  // Heroku, AWS ElastiCache provide a URL). Individual params are the
  // fallback for Docker Compose / local development.
  redis: {
    url: process.env.REDIS_URL || null,
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10),
    ttl: parseInt(process.env.REDIS_TTL || '3600', 10),
    keyPrefix: process.env.REDIS_KEY_PREFIX || 'app:',
  },

  // ── JWT ────────────────────────────────────────────────────────────
  // DECISION: Access + refresh token pair.
  // Access token: short-lived (15m default), used for API authorization.
  // Refresh token: long-lived (7d default), used to obtain new access tokens.
  // Both secrets must be different and at least 32 characters in production.
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production-min-32-chars',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-production-min-32',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    issuer: process.env.JWT_ISSUER || 'nestjs-app',
    audience: process.env.JWT_AUDIENCE || 'nestjs-app-api',
  },

  // ── Rate Limiting ──────────────────────────────────────────────────
  // DECISION: Global throttle defaults.
  // TTL = time window in SECONDS (app.module.ts converts to ms for ThrottlerModule).
  // Limit = max requests per window per IP.
  // These are global defaults — individual routes can override via @Throttle().
  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL || '60', 10),
    limit: parseInt(process.env.THROTTLE_LIMIT || '60', 10),
  },

  // ── CORS ───────────────────────────────────────────────────────────
  // DECISION: Origins as a comma-separated string in env, parsed to array.
  // This is the simplest format for .env files while supporting multiple origins.
  cors: {
    origins: process.env.CORS_ORIGINS?.split(',').map((o) => o.trim()) || [
      'http://localhost:3000',
    ],
    credentials: true,
  },

  seeder: {
    adminPhone: process.env.SEED_ADMIN_PHONE || '',
    adminPassword: process.env.SEED_ADMIN_PASSWORD || '',
    adminEmail: process.env.SEED_ADMIN_EMAIL || '',
    adminName: process.env.SEED_ADMIN_NAME || 'Super Admin',
  },

  // ── Mail (SMTP) ────────────────────────────────────────────────────
  mail: {
    host: process.env.MAIL_HOST || '',
    port: parseInt(process.env.MAIL_PORT || '587', 10),
    user: process.env.MAIL_USER || '',
    pass: process.env.MAIL_PASS || '',
    from: process.env.MAIL_FROM || 'noreply@mizanalhofaz.com',
  },

  // ── App public URL (used in email links) ──────────────────────────
  appUrl: process.env.APP_URL || 'https://mizanalhofaz.com',

  // ── Google OAuth ───────────────────────────────────────────────────
  // Used to verify ID tokens issued by Google Sign-In.
  // Client ID is public (same value baked into the web bundle).
  // No client secret is needed — we verify tokens via Google's tokeninfo
  // endpoint, which is a public API that only needs the ID token.
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
  },
});
