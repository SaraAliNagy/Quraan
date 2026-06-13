/**
 * Data Table Component - Main exports
 * A fully reusable, feature-rich data table component built on shadcn/ui and TanStack Table
 */

// Main component
export { DataTable } from "./components/data-table";

// Sub-components (for advanced customization)
export { DataTableToolbar } from "./components/data-table-toolbar";
export { DataTableColumnHeader } from "./components/data-table-column-header";
export { DataTableFilterPopover } from "./components/data-table-filter-popover";
export { DataTableFilterChips } from "./components/data-table-filter-chips";
export { DataTablePagination } from "./components/data-table-pagination";
export { DataTableRowActions } from "./components/data-table-row-actions";
export { DataTableBulkActions } from "./components/data-table-bulk-actions";
export { DataTableEmpty } from "./components/data-table-empty";
export { DataTableLoading } from "./components/data-table-loading";
export { DataTableExport } from "./components/data-table-export";
export { DataTableViewOptions } from "./components/data-table-view-options";

// Hooks (for advanced use cases)
export { useDataTable } from "./hooks/use-data-table";
export { useUrlState } from "./hooks/use-url-state";
export { useServerSide } from "./hooks/use-server-side";

// Types
export type {
  FilterType,
  ColumnFilter,
  FilterOption,
  FilterValue,
  RowAction,
  BulkAction,
  ExportFormat,
  DataTableColumn,
  PaginationConfig,
  SortConfig,
  ActiveFilters,
  DataTableState,
  ServerSideParams,
  DataTableProps,
  DataTableColumnHeaderProps,
  DataTableToolbarProps,
  DataTablePaginationProps,
} from "./types";

// Utility functions (for advanced use cases)
export {
  parseFilterValue,
  serializeFilterValue,
  isFilterValueEmpty,
  getFilterValueLabel,
  validateFilterValue,
} from "./utils/filter-utils";

export {
  serializeTableStateToUrl,
  deserializeUrlToTableState,
  tableStateToServerParams,
  debounce,
} from "./utils/url-serialization";

export {
  getVisibleColumns,
  getHiddenColumns,
  hasActiveFilters,
  hasActiveSorting,
  getSelectedRowCount,
  getTotalRowCount,
  isAllRowsSelected,
  isSomeRowsSelected,
  toggleAllRowsSelected,
  clearRowSelection,
  getColumnById,
  hasColumn,
  getSortableColumns,
  getFilterableColumns,
  resetAllFilters,
  resetAllSorting,
  resetColumnVisibility,
  setColumnVisibility,
  getCurrentPageIndex,
  getCurrentPageSize,
  goToPage,
  goToNextPage,
  goToPreviousPage,
  goToFirstPage,
  goToLastPage,
  canGoToNextPage,
  canGoToPreviousPage,
  setPageSize,
  getPageCount,
  formatColumnHeader,
  generateRowId,
  isEmptyValue,
  safeString,
  truncateText,
} from "./utils/table-utils";
