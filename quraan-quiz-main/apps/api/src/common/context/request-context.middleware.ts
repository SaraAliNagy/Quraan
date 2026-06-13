import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import {
  RequestContext,
  RequestContextService,
} from './request-context.service';
import { LocalizationService } from '../i18n/localization.service';
import { LANGUAGE_HEADER } from '../i18n/types';

/**
 * RequestContextMiddleware
 *
 * Creates a RequestContext for every incoming HTTP request and wraps
 * the entire request lifecycle in an AsyncLocalStorage context.
 *
 * WHY MIDDLEWARE (not an interceptor):
 * Middleware runs BEFORE guards, interceptors, and pipes.
 * We need the context available in guards (for auth logging) and interceptors
 * (for request timing). If this were an interceptor, guards wouldn't have access.
 *
 * CORRELATION ID STRATEGY:
 * 1. Check for incoming `x-correlation-id` header (from API gateways, load balancers,
 *    or upstream microservices)
 * 2. If missing, generate one
 * 3. Set it on both the request (for downstream code) and the response header
 *    (so the client can reference it in bug reports)
 *
 * WHY `x-correlation-id`:
 * - Industry standard header for distributed tracing
 * - Supported by most API gateways (Kong, AWS API Gateway, etc.)
 * - Lowercase per HTTP/2 convention (HTTP/2 requires lowercase headers)
 */
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const correlationHeaderKey = 'x-correlation-id';
    const requestId =
      (req.headers[correlationHeaderKey] as string) || this.generateId();
    const language = LocalizationService.resolveLanguage(
      req.headers[LANGUAGE_HEADER] as string | string[] | undefined,
    );

    // Make the correlation ID available in multiple ways:
    // 1. On the request headers (for any code that reads headers)
    req.headers[correlationHeaderKey] = requestId;
    // 2. As a direct property (convenient access in controllers)
    (req as any).requestId = requestId;
    // 3. On the response header (client can see it)
    res.setHeader('X-Correlation-ID', requestId);
    // 4. Keep resolved language visible in request/response headers
    req.headers[LANGUAGE_HEADER] = language;
    res.setHeader('Content-Language', language);

    const context: RequestContext = {
      requestId,
      language,
      startTime: Date.now(),
    };

    // Wrap the entire request lifecycle in this context
    RequestContextService.run(context, () => {
      next();
    });
  }

  /**
   * Generate a unique request ID.
   *
   * Format: `{timestamp}-{random}`
   * - Timestamp prefix makes IDs roughly sortable (useful when scanning logs)
   * - Random suffix prevents collisions in high-throughput scenarios
   *
   * NOTE: For production systems with distributed tracing needs (e.g., OpenTelemetry),
   * replace this with a proper trace ID generator. This default is sufficient
   * for single-service applications.
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  }
}
