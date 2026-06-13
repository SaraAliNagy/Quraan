/**
 * AuditLogEntry
 *
 * The input shape for creating an audit log record.
 * Used by both the AuditLogService (explicit rich logging)
 * and the AuditInterceptor (automatic safety-net logging in Step 6).
 *
 * REQUIRED vs OPTIONAL:
 * - `entityType`, `entityId`, `action` are required — they answer
 *   "what happened to what?" which is the minimum useful audit record.
 * - Everything else is optional and adds richness when available.
 *
 * DUAL LOGGING PATTERN:
 * This interface supports two logging approaches that work together:
 *
 * 1. EXPLICIT (service-level): Developer calls auditLogService.log() with
 *    full details including `changes` and `snapshot`. Used for mutations
 *    where before/after diffs are valuable.
 *
 * 2. AUTOMATIC (interceptor): The AuditInterceptor (Step 6) creates entries
 *    from request metadata (endpoint, method, user). Used as a safety net
 *    to guarantee every mutation is logged even if the developer forgets.
 *
 * The interceptor checks `RequestContextService.isAuditLogged()` — if the
 * service already logged this request, the interceptor skips its own entry
 * to avoid duplicates.
 */
export interface AuditLogEntry {
  /** The entity type affected (e.g., 'User', 'Order', 'Product') */
  entityType: string;

  /** The specific entity ID affected */
  entityId: string;

  /** The action performed (use AuditAction enum or module-specific strings) */
  action: string;

  /**
   * Before/after diff for update operations.
   * Structure: { fieldName: { from: oldValue, to: newValue } }
   *
   * Example:
   * ```
   * { status: { from: 'active', to: 'suspended' }, name: { from: 'Old', to: 'New' } }
   * ```
   */
  changes?: Record<string, { from: any; to: any }> | null;

  /**
   * Full entity snapshot, typically captured on CREATE.
   * Useful for reconstructing the state of an entity at a point in time.
   */
  snapshot?: Record<string, any> | null;

  /** User ID who performed the action. Auto-filled from RequestContext if omitted. */
  performedBy?: string;

  /** Additional context (IP address, user agent, custom data) */
  metadata?: Record<string, any>;
}
