import type {
  ApiPaginatedResponse,
  NormalizedPaginatedData,
  Pagination,
} from "@workspace/types";

const DEFAULT_PAGINATION: Pagination = {
  page: 1,
  pageSize: 20,
  total: 0,
  totalPages: 0,
};

export const normalizePaginatedResponse = <T>(
  response: ApiPaginatedResponse<T>
): NormalizedPaginatedData<T> => {
  return {
    items: Array.isArray(response.data) ? response.data : [],
    pagination: response.pagination ?? DEFAULT_PAGINATION,
  };
};
