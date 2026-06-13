"use client";

import { MoreVertical } from "lucide-react";
import { Button } from "../../button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../dropdown-menu";
import { RowAction, TranslationFunction } from "../types";
import { createTranslate } from "../utils/translation-utils";
import { Row } from "@tanstack/react-table";
import { cn } from "@workspace/ui/lib/utils";

interface DataTableRowActionsProps<TData> {
  row: Row<TData>;
  actions: RowAction<TData>[];
  t?: TranslationFunction;
}

export function DataTableRowActions<TData>({
  row,
  actions,
  t,
}: DataTableRowActionsProps<TData>) {
  const translate = createTranslate(t);

  const visibleActions = actions.filter(
    (action) => !action.show || action.show(row),
  );

  if (visibleActions.length === 0) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            "flex h-9 w-9 p-0 mx-auto transition-all duration-200",
            "hover:bg-primary/10 hover:text-primary",
            "data-[state=open]:bg-primary/15 data-[state=open]:text-primary",
            "data-[state=open]:ring-2 data-[state=open]:ring-primary/20",
          )}
          aria-label={translate("actions.openMenu")}
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-48 bg-card/95 backdrop-blur-sm border-border/50 shadow-lg"
      >
        {visibleActions.map((action, index) => (
          <DropdownMenuItem
            key={`${action.label}-${index}`}
            onClick={() => action.onClick(row)}
            className={cn(
              "cursor-pointer gap-2 px-3 py-2.5 transition-all duration-150",
              "focus:bg-muted/80",
              action.variant === "destructive"
                ? "text-destructive hover:text-destructive hover:bg-destructive/10 focus:bg-destructive/15 focus:text-destructive"
                : "hover:bg-primary/10 hover:text-primary focus:bg-primary/10 focus:text-primary",
            )}
          >
            {action.icon && (
              <action.icon
                className={cn(
                  "h-4 w-4",
                  action.variant === "destructive" && "text-destructive",
                )}
              />
            )}
            <span className="font-medium">{action.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
