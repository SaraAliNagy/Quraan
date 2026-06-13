import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { RequestContextService } from '../context/request-context.service';

/**
 * LoggingInterceptor
 *
 * Logs every HTTP request and response with performance metrics.
 *
 * APPLIED GLOBALLY in main.ts:
 * ```typescript
 * app.useGlobalInterceptors(new LoggingInterceptor());
 * ```
 *
 * WHAT IT LOGS:
 * - Incoming request: method, URL, requestId
 * - Outgoing response: method, URL, status code, duration
 * - Slow requests: warning when duration exceeds threshold
 * - Errors: method, URL, status code, duration, error message
 *
 * LOG FORMAT:
 * Each log entry has a human-readable message and a structured context
 * object. This works with both console output (development) and log
 * aggregators (DataDog, CloudWatch, ELK) that parse structured data.
 *
 * ```
 * [HTTP] --> GET /api/v1/users | req-1737123456789-abc123
 * [HTTP] <-- GET /api/v1/users | 200 | 45ms | req-1737123456789-abc123
 * ```
 *
 * WHY NOT LOG REQUEST BODIES:
 * Request bodies can contain sensitive data (passwords, tokens, PII)
 * that survives even aggressive sanitization. The template omits body
 * logging by default. Projects that need it can add a `sanitizeBody()`
 * method and log `body` in the incoming request log.
 *
 * WHAT THIS DOES NOT DO:
 * - Does not modify the request or response (read-only)
 * - Does not generate correlation IDs (that's RequestContextMiddleware)
 * - Does not handle errors (that's HttpExceptionFilter)
 * - Does not create audit logs (that's AuditInterceptor)
 */

/** Requests slower than this threshold trigger a warning log */
const SLOW_REQUEST_THRESHOLD_MS = 1000;

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { method, url } = request;
    const requestId = RequestContextService.getRequestId();
    const startTime = Date.now();

    // Log incoming request
    this.logger.log(`--> ${method} ${url} | ${requestId}`);

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          const { statusCode } = response;

          // Log successful response
          this.logger.log(
            `<-- ${method} ${url} | ${statusCode} | ${duration}ms | ${requestId}`,
          );

          // Warn on slow requests
          if (duration > SLOW_REQUEST_THRESHOLD_MS) {
            this.logger.warn(
              `Slow request: ${method} ${url} took ${duration}ms [${requestId}]`,
            );
          }
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          const statusCode = error.status || 500;

          this.logger.error(
            `<-- ${method} ${url} | ${statusCode} | ${duration}ms | ${requestId} | ${error.message}`,
          );
        },
      }),
    );
  }
}