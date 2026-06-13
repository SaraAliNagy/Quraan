import * as Joi from 'joi';

/**
 * Environment Variables Validation Schema
 *
 * WHY VALIDATE AT STARTUP:
 * Without validation, a missing JWT_SECRET would only surface when the first
 * user tries to log in — possibly hours after deployment. With Joi validation
 * in ConfigModule, the app refuses to start if critical variables are missing.
 * Fail fast, fail loud.
 *
 * ENVIRONMENT-AWARE RULES:
 * - Production: secrets and connection strings are REQUIRED. Deployment fails
 *   immediately if they're missing — no silent fallback to insecure defaults.
 * - Development/test: most variables are optional with sensible defaults,
 *   so a developer can `npm run start:dev` with minimal .env setup.
 *
 * HOW THIS IS USED:
 * ```typescript
 * // In app.module.ts
 * ConfigModule.forRoot({
 *   load: [configuration],
 *   validationSchema,
 *   validationOptions: {
 *     abortEarly: false, // Report ALL validation errors, not just the first
 *     allowUnknown: true, // Don't fail on project-specific env vars not listed here
 *   },
 * })
 * ```
 *
 * `allowUnknown: true` is critical — without it, any env var not in this schema
 * (like PATH, HOME, or project-specific vars) would cause validation to fail.
 *
 * HOW TO EXTEND FOR PROJECT-SPECIFIC VARS:
 * Option 1: Add to this schema directly (simple, works for small additions)
 * Option 2: Merge schemas:
 * ```typescript
 * const projectSchema = validationSchema.concat(Joi.object({
 *   STRIPE_SECRET_KEY: Joi.string().required(),
 * }));
 * ```
 */
export const validationSchema = Joi.object({
  // ── Application ──────────────────────────────────────────────────
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test', 'staging')
    .default('development'),
  PORT: Joi.number().default(3000),
  API_PREFIX: Joi.string().default('api'),
  API_VERSION: Joi.string().default('v1'),

  // ── MongoDB ──────────────────────────────────────────────────────
  // Single URI string — always required because the app can't function
  // without a database. In development, Joi default covers this.
  MONGODB_URI: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required().messages({
      'any.required': 'MONGODB_URI is required in production',
    }),
    otherwise: Joi.string().default('mongodb://localhost:27017/app_dev'),
  }),
  DB_POOL_SIZE: Joi.number().min(1).max(100).default(10),
  DB_SERVER_TIMEOUT: Joi.number().default(5000),
  DB_SOCKET_TIMEOUT: Joi.number().default(45000),

  // ── Redis ────────────────────────────────────────────────────────
  // URL or individual params — at least one must work.
  // Not strictly required because the app might function without Redis
  // in development (degraded mode), but production should have it.
  REDIS_URL: Joi.string().uri().allow('', null).optional(),
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('', null).optional(),
  REDIS_DB: Joi.number().min(0).max(15).default(0),
  REDIS_TTL: Joi.number().min(0).default(3600),
  REDIS_KEY_PREFIX: Joi.string().default('app:'),

  // ── JWT ──────────────────────────────────────────────────────────
  // SECURITY: min(32) enforces a minimum secret length.
  // A short secret (like 'secret') is trivially brute-forced.
  // 32 characters = 256 bits, which is the NIST recommendation for HMAC keys.
  JWT_SECRET: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.string().min(32).required().messages({
      'string.min': 'JWT_SECRET must be at least 32 characters in production',
      'any.required': 'JWT_SECRET is required in production',
    }),
    otherwise: Joi.string().optional(),
  }),
  JWT_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_SECRET: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.string().min(32).required().messages({
      'string.min': 'JWT_REFRESH_SECRET must be at least 32 characters in production',
      'any.required': 'JWT_REFRESH_SECRET is required in production',
    }),
    otherwise: Joi.string().optional(),
  }),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
  JWT_ISSUER: Joi.string().default('nestjs-app'),
  JWT_AUDIENCE: Joi.string().default('nestjs-app-api'),

  // ── Rate Limiting ────────────────────────────────────────────────
  THROTTLE_TTL: Joi.number().min(0).default(60000),
  THROTTLE_LIMIT: Joi.number().min(1).default(60),

  // ── CORS ─────────────────────────────────────────────────────────
  // Comma-separated origins string, parsed in configuration.ts
  CORS_ORIGINS: Joi.string().default('http://localhost:3000'),

  // ── Mail (SMTP) ──────────────────────────────────────────────────
  MAIL_HOST: Joi.string().allow('', null).optional(),
  MAIL_PORT: Joi.number().default(587),
  MAIL_USER: Joi.string().allow('', null).optional(),
  MAIL_PASS: Joi.string().allow('', null).optional(),
  MAIL_FROM: Joi.string().allow('', null).optional(),
  APP_URL: Joi.string().uri().default('https://mizanalhofaz.com'),

  // â”€â”€ Seeder â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  SEED_ADMIN_PHONE: Joi.string()
    .pattern(/^\+[1-9]\d{7,14}$/)
    .allow('', null)
    .optional(),
  SEED_ADMIN_PASSWORD: Joi.string().allow('', null).optional(),
  SEED_ADMIN_NAME: Joi.string().default('Super Admin'),
});
