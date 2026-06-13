/**
 * General table utility functions
 */

import { Column, Table } from "@tanstack/react-table";

/**
 * Get visible columns from table state
 */
export function getVisibleColumns<TData>(
  table: Table<TData>
): Column<TData, unknown>[] {
  return table.getAllColumns().filter((column) => column.getIsVisible());
}

/**
 * Get hidden columns from table state
 */
export function getHiddenColumns<TData>(
  table: Table<TData>
): Column<TData, unknown>[] {
  return table.getAllColumns().filter((column) => !column.getIsVisible());
}

/**
 * Check if table has any filters applied
 */
export function hasActiveFilters<TData>(table: Table<TData>): boolean {
  return table.getState().columnFilters.length > 0;
}

/**
 * Check if table has any sorting applied
 */
export function hasActiveSorting<TData>(table: Table<TData>): boolean {
  return table.getState().sorting.length > 0;
}

/**
 * Get selected row count
 */
export function getSelectedRowCount<TData>(table: Table<TData>): number {
  return table.getFilteredSelectedRowModel().rows.length;
}

/**
 * Get total row count
 */
export function getTotalRowCount<TData>(table: Table<TData>): number {
  return table.getFilteredRowModel().rows.length;
}

/**
 * Check if all rows are selected
 */
export function isAllRowsSelected<TData>(table: Table<TData>): boolean {
  return table.getIsAllRowsSelected();
}

/**
 * Check if some rows are selected (but not all)
 */
export function isSomeRowsSelected<TData>(table: Table<TData>): boolean {
  return table.getIsSomeRowsSelected();
}

/**
 * Toggle all rows selection
 */
export function toggleAllRowsSelected<TData>(table: Table<TData>): void {
  table.toggleAllRowsSelected();
}

/**
 * Clear all row selections
 */
export function clearRowSelection<TData>(table: Table<TData>): void {
  table.resetRowSelection();
}

/**
 * Get column by ID
 */
export function getColumnById<TData>(
  table: Table<TData>,
  columnId: string
): Column<TData, unknown> | undefined {
  return table.getColumn(columnId);
}

/**
 * Check if column exists
 */
export function hasColumn<TData>(
  table: Table<TData>,
  columnId: string
): boolean {
  return table.getColumn(columnId) !== undefined;
}

/**
 * Get sortable columns
 */
export function getSortableColumns<TData>(
  table: Table<TData>
): Column<TData, unknown>[] {
  return table.getAllColumns().filter((column) => column.getCanSort());
}

/**
 * Get filterable columns
 */
export function getFilterableColumns<TData>(
  table: Table<TData>
): Column<TData, unknown>[] {
  return table.getAllColumns().filter((column) => column.getCanFilter());
}

/**
 * Reset all filters
 */
export function resetAllFilters<TData>(table: Table<TData>): void {
  table.resetColumnFilters();
}

/**
 * Reset all sorting
 */
export function resetAllSorting<TData>(table: Table<TData>): void {
  table.resetSorting();
}

/**
 * Reset column visibility to default
 */
export function resetColumnVisibility<TData>(table: Table<TData>): void {
  table.resetColumnVisibility();
}

/**
 * Set column visibility
 */
export function setColumnVisibility<TData>(
  table: Table<TData>,
  columnId: string,
  visible: boolean
): void {
  table.getColumn(columnId)?.toggleVisibility(visible);
}

/**
 * Get current page index (0-based)
 */
export function getCurrentPageIndex<TData>(table: Table<TData>): number {
  return table.getState().pagination.pageIndex;
}

/**
 * Get current page size
 */
export function getCurrentPageSize<TData>(table: Table<TData>): number {
  return table.getState().pagination.pageSize;
}

/**
 * Go to specific page (0-based)
 */
export function goToPage<TData>(table: Table<TData>, pageIndex: number): void {
  table.setPageIndex(pageIndex);
}

/**
 * Go to next page
 */
export function goToNextPage<TData>(table: Table<TData>): void {
  table.nextPage();
}

/**
 * Go to previous page
 */
export function goToPreviousPage<TData>(table: Table<TData>): void {
  table.previousPage();
}

/**
 * Go to first page
 */
export function goToFirstPage<TData>(table: Table<TData>): void {
  table.setPageIndex(0);
}

/**
 * Go to last page
 */
export function goToLastPage<TData>(table: Table<TData>): void {
  table.setPageIndex(table.getPageCount() - 1);
}

/**
 * Check if can go to next page
 */
export function canGoToNextPage<TData>(table: Table<TData>): boolean {
  return table.getCanNextPage();
}

/**
 * Check if can go to previous page
 */
export function canGoToPreviousPage<TData>(table: Table<TData>): boolean {
  return table.getCanPreviousPage();
}

/**
 * Set page size
 */
export function setPageSize<TData>(
  table: Table<TData>,
  pageSize: number
): void {
  table.setPageSize(pageSize);
}

/**
 * Get page count
 */
export function getPageCount<TData>(table: Table<TData>): number {
  return table.getPageCount();
}

/**
 * Format column header text
 */
export function formatColumnHeader(header: string): string {
  // Convert camelCase to Title Case
  return header
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

/**
 * Generate unique row ID
 */
export function generateRowId(index: number): string {
  return `row-${index}`;
}

/**
 * Check if value is empty (null, undefined, empty string, empty array)
 */
export function isEmptyValue(value: any): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * Safe string conversion
 */
export function safeString(value: any): string {
  if (value === null || value === undefined) return "";
  return String(value);
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
}
