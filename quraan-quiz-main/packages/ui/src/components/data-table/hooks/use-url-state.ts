/**
 * Hook for managing URL state synchronization
 */

import { useCallback } from "react";
import { DataTableState } from "../types";
import {
  deserializeUrlToTableState,
  serializeTableStateToUrl,
} from "../utils/url-serialization";

/**
 * Hook to manage URL state for data table
 */
export function useUrlState(
  defaultPageSize: number = 10,
  defaultArchived: boolean = false
) {
  // Get initial state from URL
  const getInitialState = useCallback((): Partial<DataTableState> => {
    // Return default state if not in browser environment (server-side)
    if (typeof window === "undefined") {
      return {
        pagination: {
          pageIndex: 0,
          pageSize: defaultPageSize,
          totalRows: 0,
        },
        filters: {},
        columnVisibility: {},
        rowSelection: {},
        archived: defaultArchived,
      };
    }

    const urlParams = new URLSearchParams(window.location.search);
    return deserializeUrlToTableState(
      urlParams,
      defaultPageSize,
      defaultArchived
    );
  }, [defaultArchived, defaultPageSize]);

  // Update URL with table state
  const updateUrl = useCallback((state: DataTableState) => {
    if (typeof window === "undefined") return;

    const params = serializeTableStateToUrl(state);
    const newUrl = `${window.location.pathname}?${params.toString()}`;

    // Update URL without page reload
    window.history.replaceState(null, "", newUrl);
  }, []);

  // Get current URL state
  const getCurrentUrlState = useCallback((): Partial<DataTableState> => {
    if (typeof window === "undefined") {
      return {
        pagination: {
          pageIndex: 0,
          pageSize: defaultPageSize,
          totalRows: 0,
        },
        filters: {},
        columnVisibility: {},
        rowSelection: {},
        archived: defaultArchived,
      };
    }

    const urlParams = new URLSearchParams(window.location.search);
    return deserializeUrlToTableState(
      urlParams,
      defaultPageSize,
      defaultArchived
    );
  }, [defaultArchived, defaultPageSize]);

  // Clear URL state
  const clearUrlState = useCallback(() => {
    if (typeof window === "undefined") return;

    const newUrl = window.location.pathname;
    window.history.replaceState(null, "", newUrl);
  }, []);

  return {
    getInitialState,
    updateUrl,
    getCurrentUrlState,
    clearUrlState,
  };
}
