// packages/ui/src/components/data-table/types.ts

import { Column, ColumnDef, Row, Table } from "@tanstack/react-table";
import type { LucideIcon } from "lucide-react";

/**
 * Translation function type for i18n
 */
export type TranslationFunction = (key: string) => string;
/**
 * Filter type definitions for different column types
 */
export type FilterType =
  | "text" // Simple text search
  | "select" // Single/multi-select from values
  | "number-range" // Min/max number range
  | "date-range" // Start/end date range
  | "boolean"; // True/false toggle

/**
 * Filter configuration for a column
 */
export interface ColumnFilter {
  type: FilterType;
  label: string;
  options?: FilterOption[]; // For select type
  placeholder?: string;
  allowMultiple?: boolean; // For select type
  enableSearch?: boolean; // Client-side search in select options
}

/**
 * Filter option for select type filters
 */
export interface FilterOption {
  label: string;
  value: string;
  icon?: LucideIcon;
}

/**
 * Active filter value
 */
export type FilterValue =
  | string // text, select (single)
  | string[] // select (multiple)
  | [number, number] // number-range
  | [Date, Date] // date-range
  | boolean; // boolean

/**
 * Row action configuration
 */
export interface RowAction<TData> {
  label: string;
  icon?: LucideIcon;
  onClick: (row: Row<TData>) => void | Promise<void>;
  show?: (row: Row<TData>) => boolean; // Conditional visibility
  variant?: "default" | "destructive";
}

/**
 * Bulk action configuration (for selected rows)
 */
export interface BulkAction<TData> {
  label: string;
  icon?: LucideIcon;
  onClick: (rows: Row<TData>[]) => void | Promise<void>;
  show?: (rows: Row<TData>[]) => boolean;
  variant?: "default" | "destructive";
}

/**
 * Export format option
 */
export interface ExportFormat {
  label: string;
  value: "csv" | "excel" | "pdf" | "json";
  icon?: LucideIcon;
}

/**
 * Column configuration extending TanStack's ColumnDef
 */
export type DataTableColumn<TData, TValue = unknown> = ColumnDef<
  TData,
  TValue
> & {
  // Enhanced properties
  enableSorting?: boolean;
  enableHiding?: boolean;
  enablePinning?: boolean;
  filterConfig?: ColumnFilter;

  // Custom cell renderers
  cellClassName?: string | ((row: Row<TData>) => string);
  headerClassName?: string;
};

/**
 * Pagination configuration
 */
export interface PaginationConfig {
  pageIndex: number; // Current page (0-based)
  pageSize: number; // Rows per page
  totalRows: number; // Total rows from server
  pageSizeOptions?: number[]; // Available page size options
}

/**
 * Sort configuration
 */
export interface SortConfig {
  columnId: string;
  direction: "asc" | "desc";
}

/**
 * Active filters map
 */
export type ActiveFilters = Record<string, FilterValue>;

/**
 * Table state for URL synchronization
 */
export interface DataTableState {
  search?: string;
  archived?: boolean;
  pagination: PaginationConfig;
  sorting?: SortConfig;
  filters: ActiveFilters;
  columnVisibility: Record<string, boolean>;
  rowSelection: Record<string, boolean>;
}

/**
 * Server-side params to send to API
 */
export interface ServerSideParams {
  search?: string;
  archived?: boolean;
  page: number; // 1-based for API
  pageSize: number;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  filters: Record<string, any>;
}

/**
 * Main DataTable props
 */
export interface DataTableProps<TData> {
  // Data
  data: TData[];
  columns: DataTableColumn<TData>[];
  totalRows: number; // Total count from server

  // Server-side handler
  onServerSideChange: (params: ServerSideParams) => void | Promise<void>;
  onRefresh?: () => any;

  // Feature toggles
  enableSearch?: boolean;
  enableFilters?: boolean;
  enableSorting?: boolean;
  enablePagination?: boolean;
  enableColumnVisibility?: boolean;
  enableRowSelection?: boolean;
  enableRowExpansion?: boolean;
  enableExport?: boolean;
  enableRefresh?: boolean;
  enableArchivedToggle?: boolean;

  // Configurations
  searchPlaceholder?: string;
  rowActions?: RowAction<TData>[];
  bulkActions?: BulkAction<TData>[];
  exportFormats?: string[];
  pageSizeOptions?: number[];
  defaultPageSize?: number;
  archivedDefaultOn?: boolean;
  onRestoreRow?: (row: Row<TData>) => void | Promise<void>;

  // Row expansion
  renderExpandedRow?: (row: Row<TData>) => React.ReactNode;
  getRowCanExpand?: (row: Row<TData>) => boolean;

  // Styling
  tableClassName?: string;
  rowClassName?: string | ((row: Row<TData>) => string);

  // Empty/Loading states
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  emptyStateAction?: React.ReactNode;
  isLoading?: boolean;

  // Internationalization
  t?: TranslationFunction;

  // Advanced
  stickyHeader?: boolean;
  preserveStateInUrl?: boolean;
  urlStateKey?: string; // Prefix for URL params
}

/**
 * Column header props
 */
export interface DataTableColumnHeaderProps<TData, TValue> {
  column: Column<TData, TValue>;
  title: string;
  filterConfig?: ColumnFilter;
  t?: TranslationFunction;
}

/**
 * Toolbar props
 */
export interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  searchPlaceholder?: string;
  enableSearch?: boolean;
  enableFilters?: boolean;
  enableColumnVisibility?: boolean;
  enableExport?: boolean;
  enableRefresh?: boolean;
  enableArchivedToggle?: boolean;
  exportFormats?: string[];
  onRefresh?: () => void;
  activeFilters: ActiveFilters;
  onFilterRemove: (columnId: string) => void;
  bulkActions?: BulkAction<TData>[];
  archived?: boolean;
  onArchivedChange?: (archived: boolean) => void;
  t?: TranslationFunction;
}

/**
 * Pagination props
 */
export interface DataTablePaginationProps {
  table: Table<any>;
  totalRows: number;
  pageSizeOptions?: number[];
  t?: TranslationFunction;
}
