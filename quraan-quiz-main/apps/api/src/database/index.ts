/**
 * Database Module — Barrel Export
 *
 * Usage in app.module.ts:
 * ```typescript
 * import { DatabaseModule, RedisModule } from '@/database';
 *
 * @Module({
 *   imports: [
 *     DatabaseModule,
 *     RedisModule,
 *   ],
 * })
 * export class AppModule {}
 * ```
 *
 * Usage in services:
 * ```typescript
 * import { REDIS_CLIENT } from '@/database';
 *
 * @Injectable()
 * export class CacheService {
 *   constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}
 * }
 * ```
 */
export { DatabaseModule } from './database.module';
export { RedisModule, REDIS_CLIENT } from './redis.module';