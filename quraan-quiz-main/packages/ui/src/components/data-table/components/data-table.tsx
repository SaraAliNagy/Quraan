"use client";

import React from "react";
import { useDataTable } from "../hooks/use-data-table";
import { DataTableColumn, DataTableProps } from "../types";
import { createTranslate } from "../utils/translation-utils";
import { flexRender } from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../table";
import { cn } from "@workspace/ui/lib/utils";
import { DataTableColumnHeader } from "./data-table-column-header";
import { DataTableToolbar } from "./data-table-toolbar";
import { DataTableRowActions } from "./data-table-row-actions";
import { DataTableLoading } from "./data-table-loading";
import { DataTableEmpty } from "./data-table-empty";
import { DataTablePagination } from "./data-table-pagination";
import { Button } from "../../button";
import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { Checkbox } from "../../checkbox";

export function DataTable<TData>({
  data,
  columns,
  totalRows,
  onServerSideChange,
  onRefresh,
  enableSearch = true,
  enableFilters = true,
  enablePagination = true,
  enableColumnVisibility = true,
  enableRowSelection = false,
  enableRowExpansion = false,
  enableExport = false,
  enableRefresh = true,
  enableArchivedToggle = true,
  searchPlaceholder = "Search...",
  rowActions,
  bulkActions,
  exportFormats,
  pageSizeOptions = [10, 20, 50, 100],
  defaultPageSize = 10,
  archivedDefaultOn = false,
  onRestoreRow,
  renderExpandedRow,
  getRowCanExpand,
  tableClassName,
  rowClassName,
  emptyStateTitle = "No results found",
  emptyStateDescription = "Try adjusting your search or filters",
  emptyStateAction,
  isLoading = false,
  stickyHeader = true,
  preserveStateInUrl = true,
  urlStateKey,
  t,
}: DataTableProps<TData>) {
  const translate = createTranslate(t);

  // Effective defaults using translation
  const effectiveSearchPlaceholder =
    searchPlaceholder !== undefined
      ? searchPlaceholder
      : translate("search.placeholder");
  const effectiveEmptyTitle =
    emptyStateTitle !== undefined ? emptyStateTitle : translate("empty.title");
  const effectiveEmptyDesc =
    emptyStateDescription !== undefined
      ? emptyStateDescription
      : translate("empty.description");

  // Custom hook manages all table state and URL sync
  const {
    table,
    activeFilters,
    handleFilterRemove,
    handleSearch,
    handleRefresh,
    archived,
    handleArchivedChange,
  } = useDataTable({
    data,
    columns,
    totalRows,
    onServerSideChange,
    onRefresh,
    preserveStateInUrl,
    defaultPageSize,
    urlStateKey,
    pageSizeOptions,
    enableRowSelection,
    archivedDefaultOn,
  });

  // Show loading state only for the table body, keep toolbar and pagination visible

  const resolvedRowActions = React.useMemo(() => {
    let actions = rowActions ? [...rowActions] : [];
    if (archived) {
      actions = actions.filter((action) => action.variant !== "destructive");
    }
    if (archived && onRestoreRow) {
      actions.unshift({
        label: translate("archived.restore"),
        icon: RotateCcw,
        onClick: onRestoreRow,
      });
    }
    return actions;
  }, [archived, onRestoreRow, rowActions, translate]);

  const resolvedBulkActions = React.useMemo(() => {
    if (!archived || !bulkActions) return bulkActions;
    return bulkActions.filter((action) => action.variant !== "destructive");
  }, [archived, bulkActions]);

  const hasRowActions = resolvedRowActions.length > 0;
  const hasRowSelection = enableRowSelection;

  // Calculate total columns for colspan
  const totalColumns =
    columns.length +
    (enableRowSelection ? 1 : 0) +
    (enableRowExpansion ? 1 : 0) +
    (hasRowActions ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <DataTableToolbar
        table={table}
        searchPlaceholder={effectiveSearchPlaceholder}
        enableSearch={enableSearch}
        enableFilters={enableFilters}
        enableColumnVisibility={enableColumnVisibility}
        enableExport={enableExport}
        enableRefresh={enableRefresh}
        enableArchivedToggle={enableArchivedToggle}
        exportFormats={exportFormats}
        onRefresh={handleRefresh}
        onSearch={handleSearch}
        activeFilters={activeFilters}
        onFilterRemove={handleFilterRemove}
        bulkActions={resolvedBulkActions}
        archived={archived}
        onArchivedChange={handleArchivedChange}
        t={t}
      />

      {/* Table Container with modern styling */}
      <div className="relative overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm">
        <div className="overflow-x-auto">
          <Table className={cn(tableClassName)}>
            <TableHeader
              className={cn(
                "bg-muted/30",
                stickyHeader && "sticky top-0 z-10 backdrop-blur-sm bg-muted/50"
              )}
            >
              <TableRow className="hover:bg-transparent border-b border-border/50">
                {/* Row Selection Header - Sticky Left */}
                {hasRowSelection && (
                  <TableHead className="sticky left-0 z-20 bg-muted/30 backdrop-blur-sm ltr:border-r rtl:border-l border-border/50 w-14">
                    <div className="mr-2 flex justify-center items-center">
                      <Checkbox
                        checked={
                          table.getIsAllPageRowsSelected() ||
                          (table.getIsSomePageRowsSelected() && "indeterminate")
                        }
                        onCheckedChange={(value) =>
                          table.toggleAllPageRowsSelected(!!value)
                        }
                        aria-label={translate("selection.selectAll")}
                        className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                    </div>
                  </TableHead>
                )}

                {/* Regular Column Headers */}
                {table.getHeaderGroups().map((headerGroup) =>
                  headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="font-semibold text-foreground/90"
                    >
                      {header.isPlaceholder ? null : (
                        <DataTableColumnHeader
                          column={header.column}
                          title={header.column.columnDef.header as string}
                          filterConfig={
                            (header.column.columnDef as DataTableColumn<TData>)
                              .filterConfig
                          }
                          t={t}
                        />
                      )}
                    </TableHead>
                  ))
                )}

                {/* Row Expansion Header */}
                {enableRowExpansion && <TableHead className="w-14" />}

                {/* Row Actions Header - Sticky Right */}
                {hasRowActions && (
                  <TableHead className="sticky right-0 z-20 bg-muted/30 backdrop-blur-sm ltr:border-l rtl:border-r border-border/50 w-14 text-center font-semibold text-foreground/90">
                    {translate("actions.header")}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <DataTableLoading
                  columnCount={totalColumns}
                  rowCount={table.getState().pagination.pageSize}
                  hasRowSelection={hasRowSelection}
                  hasRowActions={hasRowActions}
                  enableRowExpansion={enableRowExpansion}
                />
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <React.Fragment key={row.id}>
                    <TableRow
                      className={cn(
                        "transition-colors hover:bg-muted/50 border-b border-border/30",
                        typeof rowClassName === "function"
                          ? rowClassName(row)
                          : rowClassName
                      )}
                    >
                      {/* Row Selection Cell - Sticky Left */}
                      {hasRowSelection && (
                        <TableCell className="sticky left-0 z-10 bg-card backdrop-blur-sm ltr:border-r rtl:border-l border-border/30">
                          <div className="mr-2 flex justify-center items-center">
                            <Checkbox
                              checked={row.getIsSelected()}
                              onCheckedChange={(value) =>
                                row.toggleSelected(!!value)
                              }
                              aria-label={translate("selection.selectRow", {
                                index: row.index + 1,
                              })}
                              className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                            />
                          </div>
                        </TableCell>
                      )}

                      {/* Regular Data Cells */}
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="py-3.5">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}

                      {/* Row Expansion Toggle */}
                      {enableRowExpansion && (
                        <TableCell>
                          {getRowCanExpand?.(row) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => row.toggleExpanded()}
                              className="h-8 w-8 p-0 hover:bg-muted/80 transition-colors"
                            >
                              {row.getIsExpanded() ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                        </TableCell>
                      )}

                      {/* Row Actions Cell - Sticky Right */}
                      {hasRowActions && (
                        <TableCell className="sticky ltr:border-l rtl:border-r border-border/30 right-0 z-10 bg-card backdrop-blur-sm">
                          <DataTableRowActions
                            row={row}
                            actions={resolvedRowActions}
                            t={t}
                          />
                        </TableCell>
                      )}
                    </TableRow>

                    {/* Expanded row content */}
                    {enableRowExpansion &&
                      row.getIsExpanded() &&
                      renderExpandedRow && (
                        <TableRow className="bg-muted/30 hover:bg-muted/40 transition-colors">
                          <TableCell colSpan={totalColumns} className="py-4">
                            {renderExpandedRow(row)}
                          </TableCell>
                        </TableRow>
                      )}
                  </React.Fragment>
                ))
              ) : (
                <DataTableEmpty
                  colSpan={totalColumns}
                  title={effectiveEmptyTitle}
                  description={effectiveEmptyDesc}
                  action={emptyStateAction}
                />
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
      {enablePagination && (
        <DataTablePagination
          table={table}
          totalRows={totalRows}
          pageSizeOptions={pageSizeOptions}
          t={t}
        />
      )}
    </div>
  );
}
