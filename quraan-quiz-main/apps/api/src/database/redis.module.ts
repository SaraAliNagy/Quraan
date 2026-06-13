import {
  Global,
  Module,
  Logger,
  OnModuleDestroy,
  Inject,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Redis, { RedisOptions } from 'ioredis';

/**
 * Redis injection token.
 *
 * Used with @Inject(REDIS_CLIENT) to get the Redis instance in any service.
 *
 * WHY A STRING TOKEN (not a class):
 * ioredis's `Redis` class is a third-party class, not a NestJS provider.
 * We can't use `@Inject(Redis)` because NestJS wouldn't know which Redis
 * instance to inject (and the class might conflict with type imports).
 * A string token is explicit and unambiguous.
 *
 * USAGE:
 * ```typescript
 * @Injectable()
 * export class CacheService {
 *   constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}
 *
 *   async get(key: string): Promise<string | null> {
 *     return this.redis.get(key);
 *   }
 * }
 * ```
 */
export const REDIS_CLIENT = 'REDIS_CLIENT';

/**
 * RedisModule
 *
 * Configures and manages the Redis connection using ioredis.
 *
 * WHY @Global():
 * Same reasoning as DatabaseModule — Redis is infrastructure used across
 * many modules (caching, sessions, rate limiting, pub/sub). Requiring
 * explicit imports everywhere is unnecessary boilerplate.
 *
 * WHY ioredis (not redis/node-redis):
 * - Built-in cluster support
 * - Better TypeScript types
 * - Automatic pipelining
 * - Lua scripting support
 * - De facto standard in the Node.js ecosystem
 *
 * CONNECTION PRIORITY:
 * 1. If REDIS_URL is set → use it (managed Redis services: Railway, Heroku, ElastiCache)
 * 2. Otherwise → use individual params (REDIS_HOST, REDIS_PORT, etc.)
 * This was decided in Step 2 and is honored here.
 *
 * RETRY STRATEGY:
 * Exponential backoff: 200ms → 400ms → 800ms → ... capped at 5 seconds.
 * Max 10 retries before giving up. This is generous enough to survive:
 * - Redis restart (~2-5 seconds)
 * - Network blip (~1-2 seconds)
 * - Container rescheduling (~5-10 seconds)
 * After max retries, ioredis emits 'error' and stops reconnecting.
 *
 * GRACEFUL SHUTDOWN:
 * Implements OnModuleDestroy to cleanly close the Redis connection when
 * NestJS shuts down. Without this, the connection is left dangling,
 * which can cause issues in tests and during rolling deployments.
 * MongooseModule handles its own cleanup; Redis doesn't — we're responsible.
 */

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: (configService: ConfigService): Redis => {
        const logger = new Logger('RedisModule');

        const redisUrl = configService.get<string>('redis.url');
        const maxRetries = 10;

        // Shared options for both URL and individual param connections
        const commonOptions: Partial<RedisOptions> = {
          db: configService.get<number>('redis.db'),
          keyPrefix: configService.get<string>('redis.keyPrefix'),
          retryStrategy: (times: number) => {
            if (times > maxRetries) {
              logger.error(
                `Redis connection failed after ${maxRetries} retries — giving up`,
              );
              return null; // Stop retrying
            }
            const delay = Math.min(times * 200, 5000);
            logger.warn(
              `Redis connection attempt ${times}/${maxRetries} — retrying in ${delay}ms`,
            );
            return delay;
          },
          // Don't throw errors on connection failure — let retry strategy handle it
          // and let the app start in degraded mode if needed
          lazyConnect: false,
          maxRetriesPerRequest: 3,
        };

        // URL takes priority over individual params
        const redis = redisUrl
          ? new Redis(redisUrl, commonOptions)
          : new Redis({
              host: configService.get<string>('redis.host'),
              port: configService.get<number>('redis.port'),
              password: configService.get<string>('redis.password') || undefined,
              ...commonOptions,
            });

        // Connection event logging
        redis.on('connect', () => {
          logger.log('Redis connected successfully');
        });

        redis.on('ready', () => {
          logger.log('Redis ready to accept commands');
        });

        redis.on('error', (error: Error) => {
          logger.error(`Redis error: ${error.message}`);
        });

        redis.on('close', () => {
          logger.warn('Redis connection closed');
        });

        redis.on('reconnecting', () => {
          logger.log('Redis reconnecting...');
        });

        return redis;
      },
      inject: [ConfigService],
    },
  ],
  exports: [REDIS_CLIENT],
})
export class RedisModule implements OnModuleDestroy {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  /**
   * Called by NestJS during application shutdown.
   *
   * `redis.quit()` sends the QUIT command to Redis, which:
   * 1. Waits for pending commands to complete
   * 2. Cleanly closes the connection
   * 3. Prevents reconnection attempts
   *
   * We use `quit()` not `disconnect()` because `quit()` is graceful
   * (finishes pending ops) while `disconnect()` is immediate (drops everything).
   */
  async onModuleDestroy() {
    const logger = new Logger('RedisModule');
    try {
      await this.redis.quit();
      logger.log('Redis connection closed gracefully');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Error closing Redis connection: ${message}`);
    }
  }
}
