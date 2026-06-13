import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import { DEFAULT_LANGUAGE, SupportedLanguage } from '../i18n/types';

/**
 * RequestContext
 *
 * The shape of per-request data available anywhere in the call stack.
 *
 * WHY THESE FIELDS:
 * - `requestId` — correlation ID for log tracing across services
 * - `userId` / `userType` — populated after JWT validation, available
 *   without injecting @Req() or passing params through every method
 * - `startTime` — for measuring request duration in logging interceptors
 * - `auditLogged` — prevents double-logging when both a service and
 *   an interceptor attempt to write an audit log for the same request
 */
export interface RequestContext {
  requestId: string;
  userId?: string;
  userType?: string;
  language: SupportedLanguage;
  startTime: number;
  auditLogged?: boolean;
}

/**
 * RequestContextService
 *
 * Provides per-request context using Node.js AsyncLocalStorage.
 *
 * WHY AsyncLocalStorage:
 * In NestJS, a request flows through middleware → guards → interceptors → pipes →
 * controller → service. Without AsyncLocalStorage, you'd have to:
 *   1. Pass requestId as a parameter through every layer, OR
 *   2. Attach it to the Request object and inject @Req() everywhere
 *
 * Both approaches pollute method signatures and create tight coupling.
 * AsyncLocalStorage gives you "ambient context" — like thread-local storage
 * in Java, but for Node.js async context.
 *
 * WHY ALL STATIC METHODS:
 * AsyncLocalStorage is inherently a singleton concept — there's one storage
 * per process, and context is tied to the async execution chain, not to an
 * instance. Making methods static means:
 *   - No need to inject the service to read context (useful in static utilities)
 *   - No accidental instance confusion
 *   - The service is still @Injectable() so NestJS can manage it in the DI
 *     container, but access is via static methods
 *
 * HOW IT WORKS:
 * 1. RequestContextMiddleware calls `RequestContextService.run(context, callback)`
 * 2. Everything inside that callback (the entire request lifecycle) can call
 *    `RequestContextService.get()` to access the context
 * 3. When the request ends, the context is automatically garbage collected
 */
@Injectable()
export class RequestContextService {
  private static storage = new AsyncLocalStorage<RequestContext>();

  /**
   * Run a callback within a request context.
   * Called once per request by RequestContextMiddleware.
   */
  static run<T>(context: RequestContext, callback: () => T): T {
    return this.storage.run(context, callback);
  }

  /** Get the full context for the current request, or undefined if outside a request */
  static get(): RequestContext | undefined {
    return this.storage.getStore();
  }

  /** Get the request/correlation ID. Returns 'unknown' if no context (e.g., background jobs) */
  static getRequestId(): string {
    return this.get()?.requestId || 'unknown';
  }

  /** Get request language, defaulting to English when unavailable */
  static getLanguage(): SupportedLanguage {
    return this.get()?.language || DEFAULT_LANGUAGE;
  }

  /** Get the authenticated user's ID, if available */
  static getUserId(): string | undefined {
    return this.get()?.userId;
  }

  /** Set the user info after JWT validation (called from AuthGuard) */
  static setUser(userId: string, userType?: string): void {
    const context = this.get();
    if (context) {
      context.userId = userId;
      context.userType = userType;
    }
  }

  /** Set request language if needed by downstream middleware/guards */
  static setLanguage(language: SupportedLanguage): void {
    const context = this.get();
    if (context) {
      context.language = language;
    }
  }

  /** Mark this request as already audit-logged (prevents duplicate entries) */
  static markAuditLogged(): void {
    const context = this.get();
    if (context) {
      context.auditLogged = true;
    }
  }

  /** Check if this request has already been audit-logged */
  static isAuditLogged(): boolean {
    return Boolean(this.get()?.auditLogged);
  }
}
