import { Global, Module, Logger } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';

/**
 * DatabaseModule
 *
 * Configures and establishes the MongoDB connection using Mongoose.
 *
 * WHY @Global():
 * Database access is infrastructure — virtually every feature module needs it.
 * Without @Global(), every module would need `imports: [DatabaseModule]`,
 * which is pure boilerplate. Global registration means MongooseModule's
 * model registration (MongooseModule.forFeature()) works everywhere.
 *
 * WHY MongooseModule.forRootAsync():
 * - `forRoot()` requires hardcoded values at decoration time
 * - `forRootAsync()` lets us inject ConfigService and read from environment
 * - This is the standard NestJS pattern for config-dependent modules
 *
 * CONNECTION LIFECYCLE:
 * 1. NestJS bootstraps → ConfigModule loads env vars
 * 2. MongooseModule.forRootAsync() calls our factory
 * 3. Mongoose attempts connection with retry logic (built into the driver)
 * 4. Connection events are logged via NestJS Logger
 * 5. On shutdown, MongooseModule handles disconnection automatically
 *
 * NOTE ON RETRY:
 * We don't implement custom retry logic here because the MongoDB Node.js driver
 * (v4+) has built-in server selection retry with `serverSelectionTimeoutMS`.
 * It will keep trying to connect/reconnect for that duration before giving up.
 * `retryWrites` and `retryReads` handle transient failures during operations.
 */

@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('DatabaseModule');
        const uri = configService.get<string>('database.uri');

        return {
          uri,

          // Connection Pool
          // maxPoolSize: maximum concurrent connections to MongoDB
          // minPoolSize: keep this many connections warm (avoids cold-start latency)
          maxPoolSize: configService.get<number>('database.options.maxPoolSize'),
          minPoolSize: 2,

          // Timeouts
          // serverSelectionTimeoutMS: how long to try finding a server before failing
          // socketTimeoutMS: how long to wait for a response after connection
          serverSelectionTimeoutMS: configService.get<number>(
            'database.options.serverSelectionTimeoutMS',
          ),
          socketTimeoutMS: configService.get<number>(
            'database.options.socketTimeoutMS',
          ),

          // Retry Configuration (MongoDB 4.2+)
          // retryWrites: automatically retry write operations on transient errors
          // retryReads: same for read operations
          retryWrites: true,
          retryReads: true,

          // Connection Events
          // connectionFactory gives us access to the underlying Mongoose connection
          // to attach event listeners for observability.
          //
          // WHY NOT console.log:
          // NestJS Logger respects log levels, includes context names like
          // [DatabaseModule], and integrates with custom transports (CloudWatch,
          // DataDog, etc.). console.log bypasses all of this.
          //
          // WHY `new Logger()` instead of injected:
          // Inside a useFactory, we don't have access to NestJS DI for the Logger.
          // Manual instantiation is the accepted pattern here.
          connectionFactory: (connection) => {
            connection.on('connected', () => {
              logger.log('MongoDB connected successfully');
            });

            connection.on('disconnected', () => {
              logger.warn('MongoDB disconnected');
            });

            connection.on('error', (error: Error) => {
              logger.error(`MongoDB connection error: ${error.message}`, error.stack);
            });

            connection.on('reconnected', () => {
              logger.log('MongoDB reconnected');
            });

            return connection;
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule {}
