"use client";

import { useMemo } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "../../button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../select";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { TranslationFunction } from "../types";
import { createTranslate } from "../utils/translation-utils";
import { cn } from "@workspace/ui/lib/utils";

interface DataTablePaginationProps {
  table: Table<any>;
  totalRows: number;
  pageSizeOptions?: number[];
  t?: TranslationFunction;
}

export function DataTablePagination({
  table,
  totalRows,
  pageSizeOptions = [10, 20, 50, 100],
  t,
}: DataTablePaginationProps) {
  const translate = createTranslate(t);
  const pageSize = table.getState().pagination.pageSize;
  const pageCount = pageSize > 0 ? Math.ceil(totalRows / pageSize) : 0;
  const currentPage = table.getState().pagination.pageIndex + 1;

  // Memoized calculation of visible page numbers (3 before, current, 3 after)
  const pageNumbers = useMemo((): (number | "ellipsis")[] => {
    const pages: (number | "ellipsis")[] = [];
    const start = Math.max(1, currentPage - 3);
    const end = Math.min(pageCount, currentPage + 3);

    if (start > 1) {
      pages.push(1);
      if (start > 2) pages.push("ellipsis");
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (end < pageCount) {
      if (end < pageCount - 1) pages.push("ellipsis");
      pages.push(pageCount);
    }

    return pages;
  }, [currentPage, pageCount]);

  const selectedRowsCount = table.getFilteredSelectedRowModel().rows.length;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 py-4 bg-muted/20 rounded-lg border border-border/30">
      {/* Selection count */}
      <div className="flex-1 text-sm font-medium text-muted-foreground">
        {selectedRowsCount > 0 ? (
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-primary/10 text-primary border border-primary/20">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            {translate("pagination.selectedCount", {
              count: selectedRowsCount,
              total: totalRows,
            })}
          </span>
        ) : (
          <span className="text-muted-foreground/70">
            {totalRows} {totalRows === 1 ? "row" : "rows"}
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
        {/* Page size selector */}
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-foreground/80 whitespace-nowrap">
            {translate("pagination.rowsPerPage")}
          </p>
          <Select
            value={`${table.getState().pagination.pageSize}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value));
            }}
          >
            <SelectTrigger className="h-9 w-[75px] bg-background/80 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-colors">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((pageSize) => (
                <SelectItem key={pageSize} value={`${pageSize}`}>
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Page navigation */}
        <div className="flex items-center gap-1.5">
          {/* First page */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            className={cn(
              "h-9 w-9 p-0 transition-all duration-200",
              "hover:bg-primary/10 hover:text-primary hover:border-primary/50",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
            aria-label="Go to first page"
          >
            <ChevronsLeft className="h-4 w-4 rtl:rotate-180" />
          </Button>

          {/* Previous page */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className={cn(
              "h-9 w-9 p-0 transition-all duration-200",
              "hover:bg-primary/10 hover:text-primary hover:border-primary/50",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
            aria-label="Go to previous page"
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          </Button>

          {/* Page numbers */}
          <div className="flex items-center gap-1">
            {pageNumbers.map((page, idx) =>
              page === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="flex items-center justify-center w-9 h-9 text-muted-foreground/60 font-medium"
                >
                  ...
                </span>
              ) : (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => table.setPageIndex((page as number) - 1)}
                  className={cn(
                    "h-9 w-9 p-0 font-medium transition-all duration-200",
                    currentPage === page
                      ? "bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/20"
                      : "hover:bg-primary/10 hover:text-primary hover:border-primary/50",
                  )}
                  aria-label={translate("pagination.goToPage", { page })}
                >
                  {page}
                </Button>
              ),
            )}
          </div>

          {/* Next page */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className={cn(
              "h-9 w-9 p-0 transition-all duration-200",
              "hover:bg-primary/10 hover:text-primary hover:border-primary/50",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
            aria-label="Go to next page"
          >
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </Button>

          {/* Last page */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.setPageIndex(pageCount - 1)}
            disabled={currentPage >= pageCount || pageCount === 0}
            className={cn(
              "h-9 w-9 p-0 transition-all duration-200",
              "hover:bg-primary/10 hover:text-primary hover:border-primary/50",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
            aria-label="Go to last page"
          >
            <ChevronsRight className="h-4 w-4 rtl:rotate-180" />
          </Button>
        </div>

        {/* Page info */}
        <div className="flex items-center justify-center min-w-[100px] text-sm font-medium text-foreground/80 bg-muted/50 px-3 py-1.5 rounded-md border border-border/30">
          {translate("pagination.pageInfo", {
            current: currentPage,
            total: pageCount,
          })}
        </div>
      </div>
    </div>
  );
}
