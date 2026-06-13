"use client";

import { Skeleton } from "../../skeleton";
import { TableCell, TableRow } from "../../table";
import { cn } from "@workspace/ui/lib/utils";

interface DataTableLoadingProps {
  columnCount?: number;
  rowCount?: number;
  hasRowSelection?: boolean;
  hasRowActions?: boolean;
  enableRowExpansion?: boolean;
}

export function DataTableLoading({
  columnCount = 5,
  rowCount = 5,
  hasRowSelection = false,
  hasRowActions = false,
  enableRowExpansion = false,
}: DataTableLoadingProps) {
  // Calculate the number of data columns (excluding sticky columns)
  const dataColumnCount =
    columnCount -
    (hasRowSelection ? 1 : 0) -
    (hasRowActions ? 1 : 0) -
    (enableRowExpansion ? 1 : 0);

  return (
    <>
      {Array.from({ length: rowCount }).map((_, i) => (
        <TableRow
          key={i}
          className="border-b border-border/30 hover:bg-transparent animate-pulse"
        >
          {/* Row Selection Column - Sticky Left */}
          {hasRowSelection && (
            <TableCell className="sticky left-0 z-10 backdrop-blur-sm ltr:border-r rtl:border-l border-border/30">
              <div className="flex justify-center items-center">
                <Skeleton className="h-4 w-4 rounded ms-2" />
              </div>
            </TableCell>
          )}

          {/* Regular Data Columns */}
          {Array.from({ length: dataColumnCount }).map((_, j) => (
            <TableCell key={`loading-${i}-${j}`} className="py-3.5">
              <Skeleton
                className={cn(
                  "h-4 rounded-md",
                  // Vary the widths for more natural look
                  j % 3 === 0 ? "w-[80%]" : j % 3 === 1 ? "w-[60%]" : "w-[90%]",
                )}
              />
            </TableCell>
          ))}

          {/* Row Expansion Column */}
          {enableRowExpansion && (
            <TableCell className="py-3.5">
              <Skeleton className="h-4 w-4 rounded-md" />
            </TableCell>
          )}

          {/* Row Actions Column - Sticky Right */}
          {hasRowActions && (
            <TableCell className="sticky rtl:border-r ltr:border-l border-border/30 right-0 z-10 backdrop-blur-sm">
              <div className="flex justify-center items-center">
                <Skeleton className="h-8 w-8 rounded-md" />
              </div>
            </TableCell>
          )}
        </TableRow>
      ))}
    </>
  );
}
