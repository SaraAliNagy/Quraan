"use client";

import { Button } from "../../button";
import { BulkAction, TranslationFunction } from "../types";
import { Row } from "@tanstack/react-table";
import { cn } from "@workspace/ui/lib/utils";

interface DataTableBulkActionsProps<TData> {
  selectedRows: Row<TData>[];
  actions: BulkAction<TData>[];
  t?: TranslationFunction;
}

export function DataTableBulkActions<TData>({
  selectedRows,
  actions,
}: DataTableBulkActionsProps<TData>) {
  const visibleActions = actions.filter(
    (action) => !action.show || action.show(selectedRows),
  );

  if (visibleActions.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-200">
      {visibleActions.map((action) => (
        <Button
          key={action.label}
          variant={action.variant || "default"}
          size="sm"
          onClick={() => action.onClick(selectedRows)}
          className={cn(
            "h-9 px-4 font-medium transition-all duration-200 shadow-sm",
            action.variant === "destructive" && "hover:bg-destructive/90",
            "hover:shadow-md",
          )}
        >
          {action.icon && <action.icon className={cn("h-4 w-4 mr-2")} />}
          <span>{action.label}</span>
        </Button>
      ))}
    </div>
  );
}
