/**
 * AuditAction
 *
 * Standardized action identifiers for the audit log system.
 *
 * WHY AN ENUM:
 * - Type safety: you can't accidentally log 'DLETE' instead of 'DELETE'
 * - Discoverability: IDE autocomplete shows all available actions
 * - Queryability: audit log queries can reliably filter by action type
 *
 * HOW TO EXTEND:
 * Module-specific actions should be added to a module-level enum:
 *
 * ```typescript
 * // In payment/constants/payment-audit-actions.constant.ts
 * export enum PaymentAuditAction {
 *   PAYMENT_INITIATED = 'PAYMENT_INITIATED',
 *   PAYMENT_COMPLETED = 'PAYMENT_COMPLETED',
 *   REFUND_ISSUED = 'REFUND_ISSUED',
 * }
 * ```
 *
 * The audit log service accepts `string` so both base and module-specific
 * enums work without modification to the core.
 */
export enum AuditAction {
  // ── CRUD Operations ────────────────────────────────────────────────
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  RESTORE = 'RESTORE',

  // ── Authentication ─────────────────────────────────────────────────
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  TOKEN_REFRESH = 'TOKEN_REFRESH',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',

  // ── Access & Permissions ───────────────────────────────────────────
  PERMISSION_CHANGE = 'PERMISSION_CHANGE',
  ACCESS_DENIED = 'ACCESS_DENIED',
}
