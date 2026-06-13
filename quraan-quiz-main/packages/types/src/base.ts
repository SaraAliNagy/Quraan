/**
 * Shared base API response types used across the monorepo.
 * Replace or extend these shapes as your API evolves.
 */
export type BaseResponse<T = unknown> = {
  success: boolean;
  data: T;
  message?: string;
  timestamp?: string;
};

export type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/**
 * Canonical backend paginated envelope:
 * { success, data: T[], pagination, ... }
 */
export type ApiPaginatedResponse<T> = BaseResponse<T[]> & {
  pagination: Pagination;
};

/**
 * UI-friendly normalized paginated shape used by web components.
 */
export type NormalizedPaginatedData<T> = {
  items: T[];
  pagination: Pagination;
};

/**
 * Backward-compatible alias kept for existing imports.
 */
export type PaginatedResponse<T> = ApiPaginatedResponse<T>;
