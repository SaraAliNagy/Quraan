/**
 * ErrorCode
 *
 * Centralized error code registry for the entire application.
 *
 * WHY THIS EXISTS:
 * - Frontend/mobile teams need a reliable contract for error handling
 * - String literals scattered across filters and services are fragile
 * - A single enum means: rename once, update everywhere (IDE refactoring works)
 * - Frontend can build a switch/map on these codes for user-facing messages
 *
 * NAMING CONVENTION:
 * - Category prefix: VALIDATION_, AUTH_, RESOURCE_, SYSTEM_
 * - Descriptive suffix: what went wrong
 * - Values are UPPER_SNAKE_CASE strings — safe for JSON serialization
 *
 * HOW TO EXTEND:
 * Each module can define its own error codes by creating a module-specific enum.
 * But errors that are common across all modules belong here.
 *
 * ```typescript
 * // In a module-specific file, e.g., payment/constants/payment-error-codes.constant.ts
 * export enum PaymentErrorCode {
 *   PAYMENT_DECLINED = 'PAYMENT_DECLINED',
 *   INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
 * }
 * ```
 */
export enum ErrorCode {
  // ── Validation Errors ──────────────────────────────────────────────
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',

  // ── Authentication & Authorization ─────────────────────────────────
  UNAUTHORIZED = 'UNAUTHORIZED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  TOKEN_INVALID = 'TOKEN_INVALID',
  REFRESH_TOKEN_EXPIRED = 'REFRESH_TOKEN_EXPIRED',
  REFRESH_TOKEN_INVALID = 'REFRESH_TOKEN_INVALID',
  FORBIDDEN = 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',

  // ── Resource Errors ────────────────────────────────────────────────
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  RESOURCE_ALREADY_EXISTS = 'RESOURCE_ALREADY_EXISTS',
  RESOURCE_CONFLICT = 'RESOURCE_CONFLICT',

  // ── System Errors ──────────────────────────────────────────────────
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  DATABASE_ERROR = 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',

  // ── Rate Limiting ──────────────────────────────────────────────────
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',

  // ── Groups & Group-Owner Applications ──────────────────────────────
  GROUP_NOT_FOUND = 'GROUP_NOT_FOUND',
  NOT_GROUP_OWNER = 'NOT_GROUP_OWNER',
  ALREADY_MEMBER = 'ALREADY_MEMBER',
  MEMBERSHIP_NOT_FOUND = 'MEMBERSHIP_NOT_FOUND',
  CANNOT_JOIN_OWN_GROUP = 'CANNOT_JOIN_OWN_GROUP',
  APPLICATION_EXISTS = 'APPLICATION_EXISTS',
  APPLICATION_NOT_FOUND = 'APPLICATION_NOT_FOUND',
  APPLICATION_NOT_PENDING = 'APPLICATION_NOT_PENDING',
  ALREADY_GROUP_OWNER = 'ALREADY_GROUP_OWNER',
  GROUP_OWNER_LIMIT_REACHED = 'GROUP_OWNER_LIMIT_REACHED',
  GROUP_MEMBER_LIMIT_REACHED = 'GROUP_MEMBER_LIMIT_REACHED',
  GROUP_JOIN_LIMIT_REACHED = 'GROUP_JOIN_LIMIT_REACHED',
}
