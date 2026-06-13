/**
 * Main hook for data table state management
 */

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  ColumnFiltersState,
  SortingState,
  ColumnDef,
} from "@tanstack/react-table";
import {
  DataTableProps,
  DataTableState,
  ActiveFilters,
  FilterValue,
} from "../types";
import { useUrlState } from "./use-url-state";
import { useServerSide } from "./use-server-side";
import { debounce } from "../utils/url-serialization";

/**
 * Main hook for data table functionality
 */
export function useDataTable<TData>({
  data,
  columns,
  totalRows,
  onServerSideChange,
  onRefresh,
  enableFilters = true,
  enableSorting = true,
  enableColumnVisibility = true,
  enableRowSelection = false,
  preserveStateInUrl = true,
  defaultPageSize = 10,
  archivedDefaultOn = false,
}: Omit<DataTableProps<TData>, "children"> & {
  pageSizeOptions?: number[];
}) {
  // URL state management
  const { getInitialState, updateUrl } = useUrlState(
    defaultPageSize,
    archivedDefaultOn
  );

  // Server-side operations
  const { updateServer, updateServerImmediate } = useServerSide({
    onServerSideChange,
  });

  // Debounced URL update to sync with server debounce timing
  const debouncedUpdateUrl = useMemo(
    () =>
      debounce((state: DataTableState) => {
        if (preserveStateInUrl) {
          updateUrl(state);
        }
      }, 300),
    [preserveStateInUrl, updateUrl],
  );

  // Track if component is still mounting to prevent premature updates
  const isMountingRef = useRef(true);
  const hasHydratedRef = useRef(false);
  const initialServerSyncDoneRef = useRef(false);

  // Local state - always initialize with defaults to avoid hydration mismatch
  const [searchValue, setSearchValue] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [rowSelection, setRowSelection] = useState({});
  const [archived, setArchived] = useState(archivedDefaultOn);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: defaultPageSize,
  });

  // Hydrate state from URL after mount (client-side only)
  useEffect(() => {
    if (!preserveStateInUrl || hasHydratedRef.current) return;

    const initialState = getInitialState();
    hasHydratedRef.current = true;

    if (initialState.search) {
      setSearchValue(initialState.search);
    }

    if (initialState.filters && Object.keys(initialState.filters).length > 0) {
      setColumnFilters(
        Object.entries(initialState.filters).map(([columnId, value]) => ({
          id: columnId,
          value: value as FilterValue,
        })),
      );
    }

    if (initialState.sorting) {
      setSorting([
        {
          id: initialState.sorting.columnId,
          desc: initialState.sorting.direction === "desc",
        },
      ]);
    }

    if (initialState.columnVisibility) {
      setColumnVisibility(initialState.columnVisibility);
    }

    if (initialState.rowSelection) {
      setRowSelection(initialState.rowSelection);
    }

    if (initialState.archived !== undefined) {
      setArchived(initialState.archived);
    }

    if (initialState.pagination) {
      setPagination({
        pageIndex: initialState.pagination.pageIndex,
        pageSize: initialState.pagination.pageSize,
      });
    }
  }, [preserveStateInUrl, getInitialState]);

  // Mark mounting as complete after first render
  useEffect(() => {
    isMountingRef.current = false;
  }, []);

  // Active filters for UI - memoized to prevent infinite loops
  const activeFilters = useMemo((): ActiveFilters => {
    const filters: ActiveFilters = {};
    columnFilters.forEach((filter) => {
      filters[filter.id] = filter.value as FilterValue;
    });
    return filters;
  }, [columnFilters]);

  // Perform initial server sync once after hydration/mounting is complete
  useEffect(() => {
    // Only run this once, after mounting is complete
    if (isMountingRef.current || initialServerSyncDoneRef.current) {
      return;
    }

    // If we're preserving URL state, wait for hydration to complete
    if (preserveStateInUrl && !hasHydratedRef.current) {
      return;
    }

    // Mark that we've done the initial sync
    initialServerSyncDoneRef.current = true;

    // Perform the initial server sync
    const tableState: DataTableState = {
      search: searchValue,
      pagination: {
        ...pagination,
        totalRows,
      },
      sorting: sorting[0]
        ? {
            columnId: sorting[0].id,
            direction: sorting[0].desc ? "desc" : "asc",
          }
        : undefined,
      filters: activeFilters,
      columnVisibility,
      rowSelection,
      archived,
    };

    updateServerImmediate(tableState);

    if (preserveStateInUrl) {
      updateUrl(tableState);
    }
  }, [
    searchValue,
    pagination,
    sorting,
    activeFilters,
    columnVisibility,
    rowSelection,
    archived,
    totalRows,
    preserveStateInUrl,
    updateServerImmediate,
    updateUrl,
  ]);

  // Enhanced columns with filtering and sorting
  const enhancedColumns = useMemo<ColumnDef<TData, any>[]>(() => {
    return columns.map((col) => ({
      ...col,
      enableSorting: enableSorting && col.enableSorting !== false,
      enableHiding: enableColumnVisibility && col.enableHiding !== false,
      enableColumnFilter: enableFilters && !!col.filterConfig,
    }));
  }, [columns, enableSorting, enableColumnVisibility, enableFilters]);

  // Create table instance
  const table = useReactTable({
    data,
    columns: enhancedColumns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),

    // State
    state: {
      globalFilter: searchValue,
      columnFilters,
      sorting,
      columnVisibility,
      rowSelection,
      pagination,
    },

    // State setters
    onGlobalFilterChange: setSearchValue,
    onColumnFiltersChange: setColumnFilters,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,

    // Configuration
    manualFiltering: true,
    manualSorting: true,
    manualPagination: true,
    pageCount: Math.ceil(totalRows / pagination.pageSize),

    // Features
    enableRowSelection,
    enableMultiRowSelection: enableRowSelection,
    enableSubRowSelection: false,
  });

  // Update server when state changes after initial sync
  useEffect(() => {
    // Skip updates during mounting or before initial sync is complete
    if (isMountingRef.current || !initialServerSyncDoneRef.current) {
      return;
    }

    const tableState: DataTableState = {
      search: searchValue,
      pagination: {
        ...pagination,
        totalRows,
      },
      sorting: sorting[0]
        ? {
            columnId: sorting[0].id,
            direction: sorting[0].desc ? "desc" : "asc",
          }
        : undefined,
      filters: activeFilters,
      columnVisibility,
      rowSelection,
      archived,
    };

    updateServer(tableState);
    debouncedUpdateUrl(tableState);
  }, [
    searchValue,
    pagination,
    sorting,
    activeFilters,
    columnVisibility,
    rowSelection,
    archived,
    totalRows,
    preserveStateInUrl,
    updateServer,
    updateUrl,
  ]);

  // Handlers
  const handleSearch = useCallback((value: string) => {
    setSearchValue(value);
    setPagination((prev) => ({ ...prev, pageIndex: 0 })); // Reset to first page
  }, []);

  const handleFilterChange = useCallback(
    (columnId: string, value: FilterValue) => {
      setColumnFilters((prev) => {
        const existing = prev.find((f) => f.id === columnId);
        if (existing) {
          if (value === undefined || value === null || value === "") {
            // Remove filter
            return prev.filter((f) => f.id !== columnId);
          } else {
            // Update filter
            return prev.map((f) => (f.id === columnId ? { ...f, value } : f));
          }
        } else if (value !== undefined && value !== null && value !== "") {
          // Add filter
          return [...prev, { id: columnId, value }];
        }
        return prev;
      });
      setPagination((prev) => ({ ...prev, pageIndex: 0 })); // Reset to first page
    },
    [],
  );

  const handleFilterRemove = useCallback(
    (columnId: string) => {
      handleFilterChange(columnId, undefined as any);
    },
    [handleFilterChange],
  );

  const handleSort = useCallback(
    (columnId: string, direction: "asc" | "desc" | false) => {
      if (direction === false) {
        setSorting([]);
      } else {
        setSorting([{ id: columnId, desc: direction === "desc" }]);
      }
      setPagination((prev) => ({ ...prev, pageIndex: 0 })); // Reset to first page
    },
    [],
  );

  const handlePagination = useCallback(
    (pageIndex: number, pageSize?: number) => {
      setPagination((prev) => ({
        pageIndex,
        pageSize: pageSize ?? prev.pageSize,
      }));
    },
    [],
  );

  const handleArchivedChange = useCallback((value: boolean) => {
    setArchived(value);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const handleRefresh = useCallback(() => {
    // If custom onRefresh is provided, use it
    if (onRefresh) {
      onRefresh();
      return;
    }

    // Otherwise, use default behavior
    const tableState: DataTableState = {
      search: searchValue,
      pagination: {
        ...pagination,
        totalRows,
      },
      sorting: sorting[0]
        ? {
            columnId: sorting[0].id,
            direction: sorting[0].desc ? "desc" : "asc",
          }
        : undefined,
      filters: activeFilters,
      columnVisibility,
      rowSelection,
      archived,
    };

    updateServerImmediate(tableState);
  }, [
    onRefresh,
    searchValue,
    pagination,
    sorting,
    activeFilters,
    columnVisibility,
    rowSelection,
    archived,
    totalRows,
    updateServerImmediate,
  ]);

  return {
    table,
    searchValue,
    activeFilters,
    handleSearch,
    handleFilterChange,
    handleFilterRemove,
    handleSort,
    handlePagination,
    archived,
    handleArchivedChange,
    handleRefresh,
  };
}
