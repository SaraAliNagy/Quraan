"use client";

import { X } from "lucide-react";
import { Badge } from "../../badge";
import { Button } from "../../button";
import { ActiveFilters, TranslationFunction } from "../types";
import { getFilterValueLabel } from "../utils/filter-utils";
import { createTranslate } from "../utils/translation-utils";
import { cn } from "@workspace/ui/lib/utils";

interface DataTableFilterChipsProps {
  activeFilters: ActiveFilters;
  onRemove: (columnId: string) => void;
  t?: TranslationFunction;
}

export function DataTableFilterChips({
  activeFilters,
  onRemove,
  t,
}: DataTableFilterChipsProps) {
  const translate = createTranslate(t);

  const filterEntries = Object.entries(activeFilters);

  if (filterEntries.length === 0) {
    return null;
  }

  const formatFilterValue = (value: any): string => {
    // Use the utility function to get proper display label
    const label = getFilterValueLabel(value);

    // Truncate if too long
    if (label.length > 30) {
      return label.substring(0, 27) + "...";
    }

    return label;
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filterEntries.map(([columnId, value]) => (
        <Badge
          key={columnId}
          variant="secondary"
          className={cn(
            "group relative gap-2 pl-3 pr-2 py-1.5 text-sm font-medium",
            "bg-primary/10 text-primary border border-primary/20",
            "hover:bg-primary/15 transition-all duration-200",
            "animate-in fade-in slide-in-from-top-1",
          )}
        >
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            <span className="capitalize text-primary/90">{columnId}:</span>
            <span className="font-semibold">{formatFilterValue(value)}</span>
          </span>
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-5 w-5 p-0 rounded-full transition-all duration-200",
              "hover:bg-primary/20 hover:text-primary",
              "group-hover:scale-110",
            )}
            onClick={() => onRemove(columnId)}
            aria-label={translate("filters.removeFilter", { columnId })}
          >
            <X className="h-3 w-3" />
          </Button>
        </Badge>
      ))}

      {filterEntries.length > 1 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            filterEntries.forEach(([columnId]) => onRemove(columnId));
          }}
          className={cn(
            "h-8 px-3 text-xs font-medium",
            "text-muted-foreground hover:text-destructive",
            "hover:bg-destructive/10 transition-all duration-200",
          )}
        >
          Clear all
        </Button>
      )}
    </div>
  );
}
