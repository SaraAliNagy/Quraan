import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { RequestContextService } from '../context/request-context.service';
import { AuditLogService } from '../../modules/audit-log/audit-log.service';
import { SKIP_AUDIT_KEY } from '../decorators/skip-audit.decorator';

/**
 * AuditInterceptor
 *
 * Automatic safety-net audit logging for all mutating HTTP requests.
 *
 * THIS IS THE SECOND HALF OF THE DUAL LOGGING APPROACH:
 *
 * 1. EXPLICIT (primary): Developers call `auditLogService.log()` in services
 *    with full details (changes, snapshots). This produces rich audit entries.
 *
 * 2. AUTOMATIC (this interceptor): Catches every POST/PUT/PATCH/DELETE
 *    that WASN'T already logged by the service. This is the safety net —
 *    it guarantees no mutation goes unrecorded, even if the developer
 *    forgets to add explicit logging.
 *
 * HOW DUPLICATE PREVENTION WORKS:
 * 1. Request comes in (POST /api/v1/orders)
 * 2. AuditInterceptor starts (wraps the handler in a tap)
 * 3. Controller calls OrdersService.create()
 * 4. OrdersService calls auditLogService.log() → marks RequestContext as audit-logged
 * 5. Response returns to the interceptor
 * 6. Interceptor checks RequestContextService.isAuditLogged() → true → SKIPS
 *
 * If step 4 doesn't happen (developer forgot), step 6 sees false → LOGS.
 *
 * WHAT THE INTERCEPTOR CAPTURES:
 * Since it operates at the HTTP layer (not the service layer), it can only
 * capture metadata from the request: method, URL, controller name, handler
 * name. It CANNOT capture before/after diffs or entity snapshots — that's
 * why explicit service-level logging is the primary approach.
 *
 * APPLIED GLOBALLY in app.module.ts:
 * ```typescript
 * providers: [
 *   { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
 * ]
 * ```
 *
 * SKIP MECHANISMS:
 * 1. GET requests are always skipped (reads don't mutate)
 * 2. @SkipAudit() decorator on route or controller
 * 3. Already audit-logged by service (RequestContext check)
 */

/** HTTP methods that represent mutations and should be audit-logged */
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly auditLogService: AuditLogService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const method = request.method.toUpperCase();

    // Skip non-mutating methods — reads don't need audit logging
    if (!MUTATING_METHODS.has(method)) {
      return next.handle();
    }

    // Skip if @SkipAudit() decorator is present
    const skipAudit = this.reflector.getAllAndOverride<boolean>(SKIP_AUDIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skipAudit) {
      return next.handle();
    }

    // Capture context before the handler runs
    const controllerName = context.getClass().name.replace('Controller', '');
    const handlerName = context.getHandler().name;

    return next.handle().pipe(
      tap({
        next: () => {
          // If the service already logged this request, skip
          if (RequestContextService.isAuditLogged()) {
            return;
          }

          // Safety-net: log a basic audit entry
          this.auditLogService
            .log({
              entityType: controllerName,
              entityId: this.extractEntityId(request) || 'unknown',
              action: this.mapHttpMethodToAction(method),
              metadata: {
                source: 'interceptor',
                handler: `${controllerName}.${handlerName}`,
                method,
                path: request.url,
              },
            })
            .catch((error) => {
              // Fire-and-forget — don't block the response
              this.logger.error(
                `Interceptor audit log failed: ${error.message}`,
              );
            });
        },
        // Don't audit failed requests — the error filter handles error logging
      }),
    );
  }

  /**
   * Extract entity ID from request params.
   *
   * Checks common param patterns: :id, :entityId.
   * Falls back to null if no ID is found in the URL.
   */
  private extractEntityId(request: Request): string | null {
    return (
      (request.params as any)?.id ||
      (request.params as any)?.entityId ||
      null
    );
  }

  /**
   * Map HTTP method to an audit action string.
   */
  private mapHttpMethodToAction(method: string): string {
    const actionMap: Record<string, string> = {
      POST: 'CREATE',
      PUT: 'UPDATE',
      PATCH: 'UPDATE',
      DELETE: 'DELETE',
    };
    return actionMap[method] || method;
  }
}