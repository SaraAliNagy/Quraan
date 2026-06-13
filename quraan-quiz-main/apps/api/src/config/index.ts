/**
 * Config Module — Barrel Export
 *
 * Usage in app.module.ts:
 * ```typescript
 * import { configuration, validationSchema } from '@/config';
 *
 * @Module({
 *   imports: [
 *     ConfigModule.forRoot({
 *       load: [configuration],
 *       validationSchema,
 *       validationOptions: {
 *         abortEarly: false,
 *         allowUnknown: true,
 *       },
 *       isGlobal: true,
 *     }),
 *   ],
 * })
 * export class AppModule {}
 * ```
 */
export { default as configuration } from './configuration';
export { validationSchema } from './validation.schema';
