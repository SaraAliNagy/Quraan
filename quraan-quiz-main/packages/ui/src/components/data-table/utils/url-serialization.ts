/**
 * URL serialization utilities for data table state management
 */

import { DataTableState, ServerSideParams } from "../types";

/**
 * Serialize table state to URL search params
 */
export function serializeTableStateToUrl(
  state: DataTableState
): URLSearchParams {
  const params = new URLSearchParams();

  // Search
  if (state.search) {
    params.set("search", state.search);
  }

  // Archived
  if (state.archived !== undefined) {
    params.set("archived", state.archived ? "true" : "false");
  }

  // Pagination
  params.set("page", (state.pagination.pageIndex + 1).toString());
  params.set("pageSize", state.pagination.pageSize.toString());

  // Sorting
  if (state.sorting) {
    params.set("sort", `${state.sorting.columnId}:${state.sorting.direction}`);
  }

  // Filters
  const filterEntries = Object.entries(state.filters);
  if (filterEntries.length > 0) {
    const filterString = filterEntries
      .map(([key, value]) => {
        if (
          Array.isArray(value) &&
          value.length === 2 &&
          value[0] instanceof Date
        ) {
          // Date range
          const [start, end] = value as [Date, Date];
          return `${key}:${start.toISOString().split("T")[0]}_${end.toISOString().split("T")[0]}`;
        } else if (
          Array.isArray(value) &&
          value.length === 2 &&
          typeof value[0] === "number"
        ) {
          // Number range
          const [min, max] = value as [number, number];
          return `${key}:${min}-${max}`;
        } else if (Array.isArray(value)) {
          // Array values (select multiple)
          return `${key}:${value.join(",")}`;
        } else {
          return `${key}:${value}`;
        }
      })
      .join("|");
    params.set("filters", filterString);
  }

  // Column visibility
  const visibleColumns = Object.entries(state.columnVisibility)
    .filter(([, visible]) => visible)
    .map(([columnId]) => columnId);

  if (visibleColumns.length > 0) {
    params.set("columns", visibleColumns.join(","));
  }

  return params;
}

/**
 * Deserialize URL search params to table state
 */
export function deserializeUrlToTableState(
  searchParams: URLSearchParams,
  defaultPageSize: number = 10,
  defaultArchived: boolean = false
): Partial<DataTableState> {
  const state: Partial<DataTableState> = {
    pagination: {
      pageIndex: Number(searchParams.get("page") || 1) - 1,
      pageSize: Number(searchParams.get("pageSize") || defaultPageSize),
      totalRows: 0,
    },
    filters: {},
    columnVisibility: {},
    rowSelection: {},
    archived: defaultArchived,
  };

  // Search
  const search = searchParams.get("search");
  if (search) state.search = search;

  // Sorting
  const sort = searchParams.get("sort");
  if (sort) {
    const [columnId, direction] = sort.split(":");
    if (columnId && direction) {
      state.sorting = {
        columnId,
        direction: direction as "asc" | "desc",
      };
    }
  }

  // Archived
  const archivedParam = searchParams.get("archived");
  if (archivedParam !== null) {
    state.archived = archivedParam === "true" || archivedParam === "1";
  }

  // Filters
  const filters = searchParams.get("filters");
  if (filters) {
    const filterMap: Record<string, any> = {};
    filters.split("|").forEach((filter) => {
      const colonIndex = filter.indexOf(":");
      if (colonIndex === -1) return;

      const key = filter.substring(0, colonIndex);
      const value = filter.substring(colonIndex + 1);

      if (!value || !key) return;

      if (value.includes(",") && !value.includes("_")) {
        // Multiple values (not date range)
        filterMap[key] = value.split(",");
      } else if (value.includes("_")) {
        // Date range (format: YYYY-MM-DD_YYYY-MM-DD)
        const [start, end] = value.split("_");
        if (start && end) {
          filterMap[key] = [new Date(start), new Date(end)];
        }
      } else if (/^-?\d+--?\d+$/.test(value)) {
        // Number range (format: num-num or -num-num or num--num or -num--num)
        // Match pattern: optional minus, digits, single dash, optional minus, digits
        const match = value.match(/^(-?\d+)-(-?\d+)$/);
        if (match) {
          const min = Number(match[1]);
          const max = Number(match[2]);
          if (!isNaN(min) && !isNaN(max)) {
            filterMap[key] = [min, max];
          }
        }
      } else if (value === "true" || value === "false") {
        // Boolean
        filterMap[key] = value === "true";
      } else {
        // Single value
        filterMap[key] = value;
      }
    });
    state.filters = filterMap;
  }

  return state;
}

/**
 * Convert table state to server-side params
 */
export function tableStateToServerParams(
  state: DataTableState
): ServerSideParams {
  return {
    search: state.search,
    archived: state.archived,
    page: state.pagination.pageIndex + 1,
    pageSize: state.pagination.pageSize,
    sortBy: state.sorting?.columnId,
    sortDirection: state.sorting?.direction,
    filters: state.filters,
  };
}

/**
 * Debounce function for search/filter operations
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}
