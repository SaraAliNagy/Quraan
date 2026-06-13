"use client";

/**
 * DataTableToolbar - Top toolbar containing search, filter chips, bulk actions, and utilities
 */
import { useId } from "react";
import { Table } from "@tanstack/react-table";
import { Search, RefreshCw } from "lucide-react";
import { Button } from "../../button";
import { Input } from "../../input";
import { DataTableFilterChips } from "./data-table-filter-chips";
import { DataTableViewOptions } from "./data-table-view-options";
import { DataTableExport } from "./data-table-export";
import { DataTableBulkActions } from "./data-table-bulk-actions";
import { Switch } from "../../switch";
import { Label } from "../../label";
import { ActiveFilters, BulkAction, TranslationFunction } from "../types";
import { createTranslate } from "../utils/translation-utils";
import { cn } from "@workspace/ui/lib/utils";

interface DataTableToolbarProps<TData> {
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
  onSearch?: (value: string) => void;
  activeFilters: ActiveFilters;
  onFilterRemove: (columnId: string) => void;
  bulkActions?: BulkAction<TData>[];
  archived?: boolean;
  onArchivedChange?: (archived: boolean) => void;
  t?: TranslationFunction;
}

export function DataTableToolbar<TData>({
  table,
  searchPlaceholder = "Search...",
  enableSearch,
  enableFilters,
  enableColumnVisibility,
  enableExport,
  enableRefresh,
  enableArchivedToggle,
  exportFormats,
  onRefresh,
  onSearch,
  activeFilters,
  onFilterRemove,
  bulkActions,
  archived,
  onArchivedChange,
  t,
}: DataTableToolbarProps<TData>) {
  const translate = createTranslate(t);
  const selectedRows = table.getFilteredSelectedRowModel().rows;
  const archivedToggleId = useId();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-muted/30 backdrop-blur-sm border border-border/50">
        <div className="flex flex-1 items-center gap-3 flex-wrap">
          {/* Global Search */}
          {enableSearch && (
            <div className="relative group">
              <Search className="absolute z-10 left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <Input
                placeholder={searchPlaceholder}
                value={(table.getState().globalFilter as string) || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  table.setGlobalFilter(value);
                  onSearch?.(value);
                }}
                className={cn(
                  "h-9 w-[200px] lg:w-[320px] !pl-10 pr-4",
                  "bg-background/80 backdrop-blur-sm",
                  "border-border/50 focus-visible:border-primary/50",
                  "transition-all duration-200",
                  "placeholder:text-muted-foreground/60"
                )}
                aria-label={translate("search.ariaLabel")}
              />
            </div>
          )}

          {/* Active Filter Chips */}
          {enableFilters && (
            <DataTableFilterChips
              activeFilters={activeFilters}
              onRemove={onFilterRemove}
              t={t}
            />
          )}

          {/* Bulk Actions (shown when rows selected) */}
          {selectedRows.length > 0 && bulkActions && (
            <div className="flex items-center gap-2 ps-2 border-s-2 border-primary/30">
              <span className="text-sm font-medium text-muted-foreground">
                {selectedRows.length} {translate("selection.selected")}
              </span>
              <DataTableBulkActions
                selectedRows={selectedRows}
                actions={bulkActions}
                t={t}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Archived Toggle */}
          {enableArchivedToggle && (
            <div className="flex items-center gap-2 rounded-md border border-border/50 bg-background/70 px-2.5 py-1">
              <Switch
                id={archivedToggleId}
                checked={!!archived}
                onCheckedChange={(value) =>
                  onArchivedChange?.(Boolean(value))
                }
                aria-label={translate("archived.toggle")}
              />
              <Label
                htmlFor={archivedToggleId}
                className="text-xs font-medium text-muted-foreground"
              >
                {translate("archived.toggle")}
              </Label>
            </div>
          )}

          {/* Column Visibility */}
          {enableColumnVisibility && (
            <DataTableViewOptions table={table} t={t} />
          )}

          {/* Export */}
          {enableExport && exportFormats && (
            <DataTableExport enabledFormats={exportFormats} t={t} />
          )}

          {/* Refresh */}
          {enableRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              className={cn(
                "h-9 px-3 transition-all duration-200",
                "hover:bg-primary/10 hover:text-primary hover:border-primary/50"
              )}
              aria-label={translate("refresh.ariaLabel")}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
