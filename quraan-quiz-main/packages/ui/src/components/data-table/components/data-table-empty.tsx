"use client";

import { SearchX } from "lucide-react";
import { TableCell, TableRow } from "../../table";

interface DataTableEmptyProps {
  colSpan: number;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function DataTableEmpty({
  colSpan,
  title = "No results found",
  description = "Try adjusting your search or filters",
  action,
}: DataTableEmptyProps) {
  return (
    <TableRow className="hover:bg-transparent border-none">
      <TableCell colSpan={colSpan} className="h-[400px]">
        <div className="flex flex-col items-center justify-center h-full space-y-4 text-center px-4">
          {/* Icon with animated background */}
          <div className="relative">
            <div className="absolute inset-0 bg-primary/5 rounded-full blur-2xl animate-pulse" />
            <div className="relative flex items-center justify-center w-20 h-20 rounded-full bg-muted/50 border-2 border-border/50">
              <SearchX className="h-10 w-10 text-muted-foreground/60" />
            </div>
          </div>

          {/* Text content */}
          <div className="space-y-2 max-w-md">
            <h3 className="text-xl font-semibold text-foreground tracking-tight">
              {title}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description}
            </p>
          </div>

          {/* Optional action button */}
          {action && (
            <div className="mt-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
              {action}
            </div>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
