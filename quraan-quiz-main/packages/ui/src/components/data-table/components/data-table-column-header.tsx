"use client";

import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "../../button";
import { DataTableColumnHeaderProps } from "../types";
import { DataTableFilterPopover } from "./data-table-filter-popover";
import { createTranslate } from "../utils/translation-utils";
import { cn } from "@workspace/ui/lib/utils";

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  filterConfig,
  t,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const isSorted = column.getIsSorted();
  const isFiltered = column.getFilterValue() !== undefined;

  const translate = createTranslate(t);

  return (
    <div className="flex items-center gap-1">
      {/* Combined Sort and Title Button */}
      {column.getCanSort() ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            // Implement three-state toggle: unsorted -> asc -> desc -> unsorted
            if (isSorted === "asc") {
              column.toggleSorting(true); // Set to descending
            } else if (isSorted === "desc") {
              column.clearSorting(); // Clear sorting
            } else {
              column.toggleSorting(false); // Set to ascending
            }
          }}
          className={cn(
            "ltr:-ml-3 rtl:-mr-3 h-9 px-3 font-semibold transition-all hover:bg-muted/80",
            isSorted && "text-primary"
          )}
          aria-label={translate("filters.sortBy", {
            title,
            direction:
              isSorted === "asc"
                ? translate("directions.descending")
                : isSorted === "desc"
                  ? translate("directions.clear")
                  : translate("directions.ascending"),
          })}
          aria-sort={
            isSorted === "asc"
              ? "ascending"
              : isSorted === "desc"
                ? "descending"
                : "none"
          }
        >
          <span className="flex items-center gap-2">
            {title}
            <span className="inline-flex">
              {isSorted === "asc" ? (
                <ArrowUp className="h-4 w-4 text-primary" aria-hidden="true" />
              ) : isSorted === "desc" ? (
                <ArrowDown
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
              ) : (
                <ArrowUpDown
                  className="h-4 w-4 opacity-50"
                  aria-hidden="true"
                />
              )}
            </span>
          </span>
        </Button>
      ) : (
        <span className="px-3 py-2 font-semibold text-foreground/90">
          {title}
        </span>
      )}
      {/* Filter Popover */}
      {filterConfig && (
        <div className="relative">
          <DataTableFilterPopover
            column={column}
            filterConfig={filterConfig}
            t={t}
          />
          {/* Active filter indicator */}
          {isFiltered && (
            <div className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background animate-pulse" />
          )}
        </div>
      )}
    </div>
  );
}
