/**
 * IBaseDocument
 *
 * The foundational contract for every document in the system.
 * Any entity stored in MongoDB must satisfy this interface.
 *
 * WHY THIS EXISTS:
 * - Enforces consistency: every document has audit fields and soft-delete support
 * - Enables generic services/repositories: you can write utility functions
 *   that operate on `IBaseDocument` without knowing the specific entity
 * - Type safety: catch missing fields at compile time, not runtime
 *
 * DESIGN DECISIONS:
 * - `id` is optional because it's assigned by MongoDB, not by us
 * - `status` is a string (not an enum) so each module defines its own valid statuses
 *   via a project-specific enum. The base only mandates the field exists.
 * - Soft delete uses three fields:
 *     `isDeleted` — queryable boolean flag (indexed, used in every filter)
 *     `deletedAt` — audit trail (when was it deleted?)
 *     `deletedBy` — accountability (who deleted it?)
 *   This separates the "query concern" from the "audit concern"
 */
export interface IBaseDocument {
  id?: string;
  status: string;
  isDeleted: boolean;
  deletedAt?: Date;
  deletedBy?: string;
  createdBy: string;
  modifiedBy: string;
  createdAt: Date;
  modifiedAt: Date;
}

/**
 * IBaseQueryOptions
 *
 * Standard query parameters for any list/search endpoint.
 * Every controller that returns a list should accept these options.
 *
 * DESIGN DECISIONS:
 * - Supports both page-based (`page` + `pageSize`) and offset-based pagination.
 *   Why both? Page-based is simpler for frontend paginated tables.
 *   Offset-based is needed for infinite scroll or cursor-like patterns.
 * - `filters` is a loose Record<string, any> intentionally. Each module's
 *   controller validates its own filter shape — the base just transports them.
 * - `sortDirection` defaults to 'desc' because most lists show newest first.
 */
export interface IBaseQueryOptions {
  page?: number;
  pageSize?: number;
  offset?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  filters?: Record<string, any>;
}
