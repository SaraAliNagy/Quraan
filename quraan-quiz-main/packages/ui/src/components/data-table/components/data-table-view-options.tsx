"use client";

import { Settings2 } from "lucide-react";
import { Button } from "../../button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../dropdown-menu";
import { Table } from "@tanstack/react-table";
import { TranslationFunction } from "../types";
import { createTranslate } from "../utils/translation-utils";
import { cn } from "@workspace/ui/lib/utils";

interface DataTableViewOptionsProps<TData> {
  table: Table<TData>;
  t?: TranslationFunction;
}

export function DataTableViewOptions<TData>({
  table,
  t,
}: DataTableViewOptionsProps<TData>) {
  const translate = createTranslate(t);
  const getColumnLabel = (
    column: ReturnType<Table<TData>["getAllColumns"]>[number]
  ) => {
    const header = column.columnDef.header;
    if (typeof header === "string" || typeof header === "number") {
      return String(header);
    }
    const meta = column.columnDef.meta as
      | { label?: string; title?: string }
      | undefined;
    return meta?.label || meta?.title || column.id;
  };

  const columns = table
    .getAllColumns()
    .filter(
      (column) =>
        typeof column.accessorFn !== "undefined" && column.getCanHide()
    );

  const visibleCount = columns.filter((col) => col.getIsVisible()).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 px-3 gap-2 font-medium transition-all duration-200",
            "hover:bg-primary/10 hover:text-primary hover:border-primary/50",
            "data-[state=open]:bg-primary/10 data-[state=open]:text-primary",
            "data-[state=open]:border-primary/50"
          )}
        >
          <Settings2 className="h-4 w-4" />
          <span>{translate("view.view")}</span>
          <span className="ml-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary/20 px-1.5 text-xs font-semibold text-primary">
            {visibleCount}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[200px] bg-card/95 backdrop-blur-sm border-border/50 shadow-lg"
      >
        <DropdownMenuLabel className="flex items-center gap-2 text-foreground/90 font-semibold">
          <Settings2 className="h-4 w-4 text-primary" />
          {translate("view.toggleColumns")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border/50" />
        <div className="max-h-[300px] overflow-y-auto px-1 py-1 space-y-0.5">
          {columns.map((column) => {
            const isVisible = column.getIsVisible();
            const isOnlyVisibleColumn = visibleCount === 1 && isVisible;
            return (
              <DropdownMenuCheckboxItem
                key={column.id}
                className={cn(
                  "capitalize cursor-pointer transition-all duration-150 rounded-md",
                  "focus:bg-muted/80 px-3 py-2",
                  isVisible
                    ? "bg-primary/5 hover:bg-primary/10"
                    : "hover:bg-muted/60",
                  "data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed"
                )}
                checked={isVisible}
                disabled={isOnlyVisibleColumn}
                onSelect={(event) => event.preventDefault()}
                onCheckedChange={(value) => {
                  if (!value && isOnlyVisibleColumn) return;
                  column.toggleVisibility(!!value);
                }}
              >
                <span className="ps-4 flex items-center gap-2 font-medium">
                  {getColumnLabel(column)}
                </span>
              </DropdownMenuCheckboxItem>
            );
          })}
        </div>
        {columns.length > 0 && (
          <>
            <DropdownMenuSeparator className="bg-border/50 my-1" />
            <div className="px-2 py-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  columns.forEach((column) => column.toggleVisibility(true));
                }}
                className="w-full h-8 text-xs font-medium hover:bg-primary/10 hover:text-primary transition-colors"
              >
                Show All
              </Button>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
