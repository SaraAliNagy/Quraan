"use client";

import { useState } from "react";
import { Column } from "@tanstack/react-table";
import { Filter } from "lucide-react";
import { Button } from "../../button";
import { Input } from "../../input";
import { Checkbox } from "../../checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "../../popover";
import { ColumnFilter, FilterValue, TranslationFunction } from "../types";
import { createTranslate } from "../utils/translation-utils";
import { cn } from "@workspace/ui/lib/utils";

interface DataTableFilterPopoverProps<TData, TValue> {
  column: Column<TData, TValue>;
  filterConfig: ColumnFilter;
  t?: TranslationFunction;
}

export function DataTableFilterPopover<TData, TValue>({
  column,
  filterConfig,
  t,
}: DataTableFilterPopoverProps<TData, TValue>) {
  const translate = createTranslate(t);

  const [isOpen, setIsOpen] = useState(false);
  const [filterValue, setFilterValue] = useState<FilterValue | undefined>(
    column.getFilterValue() as FilterValue
  );
  const [showDateWarning, setShowDateWarning] = useState(false);

  const handleApply = () => {
    // For date-range filters, require both dates to be present
    if (filterConfig.type === "date-range" && filterValue) {
      const [start, end] = filterValue as [Date, Date];
      if (!start || !end) {
        setShowDateWarning(true); // Show warning only when user tries to apply
        return; // Don't apply if either date is missing
      }
    }
    setShowDateWarning(false); // Hide warning when valid
    column.setFilterValue(filterValue);
    setIsOpen(false);
  };

  // Check if date range filter is valid (both dates present)
  const isDateRangeValid = () => {
    if (filterConfig.type !== "date-range" || !filterValue) return true;
    const [start, end] = filterValue as [Date, Date];
    return !!(start && end);
  };

  const handleClear = () => {
    setFilterValue(undefined);
    column.setFilterValue(undefined);
    setIsOpen(false);
  };

  const isFiltered = column.getFilterValue() !== undefined;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-8 w-8 p-0 transition-all duration-200",
            "hover:bg-primary/10 hover:text-primary",
            isFiltered &&
              "bg-primary/15 text-primary hover:bg-primary/20 ring-2 ring-primary/20"
          )}
          aria-label={translate("filters.filterAria", {
            label: filterConfig.label,
          })}
        >
          <Filter
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              isOpen && "scale-110"
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 p-0 shadow-lg border-border/50 bg-card/95 backdrop-blur-sm"
        align="start"
      >
        <div className="space-y-4 p-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/50">
            <h4 className="font-semibold text-foreground flex items-center gap-2">
              <Filter className="h-4 w-4 text-primary" />
              {filterConfig.label}
            </h4>
            {isFiltered && (
              <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                Active
              </span>
            )}
          </div>

          {/* Render filter UI based on type */}
          <div className="space-y-3">
            {filterConfig.type === "text" && (
              <Input
                placeholder={filterConfig.placeholder}
                value={(filterValue as string) || ""}
                onChange={(e) => setFilterValue(e.target.value)}
                className="h-9 bg-background/80 border-border/50 focus-visible:border-primary/50 transition-colors"
              />
            )}

            {filterConfig.type === "select" && (
              <FilterSelect
                options={filterConfig.options || []}
                value={filterValue || undefined}
                onChange={setFilterValue}
                allowMultiple={filterConfig.allowMultiple}
                enableSearch={filterConfig.enableSearch}
                translate={translate}
              />
            )}

            {filterConfig.type === "number-range" && (
              <FilterNumberRange
                value={filterValue as [number, number]}
                onChange={setFilterValue}
                translate={translate}
              />
            )}

            {filterConfig.type === "date-range" && (
              <FilterDateRange
                value={filterValue as [Date, Date]}
                onChange={setFilterValue}
                translate={translate}
                onHideWarning={() => setShowDateWarning(false)}
                showDateWarning={showDateWarning}
              />
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 pt-3 border-t border-border/50">
            <Button
              onClick={handleApply}
              size="sm"
              disabled={!isDateRangeValid()}
              className="flex-1 h-9 font-medium shadow-sm disabled:opacity-50"
            >
              {translate("filters.apply")}
            </Button>
            <Button
              onClick={handleClear}
              variant="outline"
              size="sm"
              className="h-9 font-medium hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-colors"
            >
              {translate("filters.clear")}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Sub-components for each filter type
function FilterSelect({
  options,
  value,
  onChange,
  allowMultiple,
  enableSearch,
  translate,
}: {
  options: { label: string; value: string }[];
  value: FilterValue | undefined;
  onChange: (value: FilterValue | undefined) => void;
  allowMultiple?: boolean;
  enableSearch?: boolean;
  translate: (key: string, params?: Record<string, string | number>) => string;
}) {
  const [search, setSearch] = useState("");

  const filteredOptions = enableSearch
    ? options.filter((opt) =>
        opt.label.toLowerCase().includes(search.toLowerCase())
      )
    : options;

  return (
    <div className="space-y-3">
      {enableSearch && (
        <Input
          placeholder={translate("filters.searchOptions")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 bg-background/80 border-border/50 focus-visible:border-primary/50 transition-colors"
        />
      )}
      <div className="max-h-[220px] overflow-y-auto space-y-1 pr-1 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
        {filteredOptions.length > 0 ? (
          filteredOptions.map((option) => (
            <label
              key={option.value}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-all duration-150",
                "hover:bg-muted/80",
                (allowMultiple
                  ? (value as string[])?.includes(option.value)
                  : value === option.value) &&
                  "bg-primary/10 hover:bg-primary/15 border border-primary/20"
              )}
            >
              {allowMultiple ? (
                <Checkbox
                  checked={(value as string[])?.includes(option.value)}
                  onCheckedChange={(checked) => {
                    const current = (value as string[]) || [];
                    onChange(
                      checked
                        ? [...current, option.value]
                        : current.filter((v) => v !== option.value)
                    );
                  }}
                  className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
              ) : (
                <input
                  type="radio"
                  checked={value === option.value}
                  onChange={() => onChange(option.value)}
                  className="h-4 w-4 text-primary focus:ring-primary focus:ring-offset-0 cursor-pointer"
                />
              )}
              <span className="text-sm font-medium">{option.label}</span>
            </label>
          ))
        ) : (
          <div className="text-center py-6 text-sm text-muted-foreground">
            No options found
          </div>
        )}
      </div>
    </div>
  );
}

function FilterNumberRange({
  value,
  onChange,
  translate,
}: {
  value: [number, number];
  onChange: (value: FilterValue) => void;
  translate: (key: string, params?: Record<string, string | number>) => string;
}) {
  const [min, max] = value || [undefined, undefined];

  return (
    <div className="space-y-2">
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
            {translate("filters.min")}
          </label>
          <Input
            type="number"
            placeholder="0"
            value={min ?? ""}
            onChange={(e) => {
              const val =
                e.target.value === "" ? undefined : Number(e.target.value);
              onChange([val, max] as [number, number]);
            }}
            className="h-9 bg-background/80 border-border/50 focus-visible:border-primary/50 transition-colors"
          />
        </div>
        <div className="flex items-end pb-2">
          <span className="text-muted-foreground">—</span>
        </div>
        <div className="flex-1">
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
            {translate("filters.max")}
          </label>
          <Input
            type="number"
            placeholder="999"
            value={max ?? ""}
            onChange={(e) => {
              const val =
                e.target.value === "" ? undefined : Number(e.target.value);
              onChange([min, val] as [number, number]);
            }}
            className="h-9 bg-background/80 border-border/50 focus-visible:border-primary/50 transition-colors"
          />
        </div>
      </div>
    </div>
  );
}

function FilterDateRange({
  value,
  onChange,
  translate,
  onHideWarning,
  showDateWarning,
}: {
  value: [Date, Date];
  onChange: (value: FilterValue) => void;
  translate: (key: string, params?: Record<string, string | number>) => string;
  onHideWarning: () => void;
  showDateWarning: boolean;
}) {
  const [start, end] = value || [undefined, undefined];

  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
          {translate("filters.startDate")}
        </label>
        <Input
          type="date"
          placeholder={translate("filters.startDate")}
          value={start ? start.toISOString().split("T")[0] : ""}
          onChange={(e) => {
            if (e.target.value) {
              const newStart = new Date(e.target.value);
              if (!isNaN(newStart.getTime())) {
                onChange([newStart, end] as [Date, Date]);
              }
            } else {
              onChange([undefined, end] as any);
            }
            onHideWarning(); // Hide warning when user changes dates
          }}
          className="h-9 bg-background/80 border-border/50 focus-visible:border-primary/50 transition-colors"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
          {translate("filters.endDate")}
        </label>
        <Input
          type="date"
          placeholder={translate("filters.endDate")}
          value={end ? end.toISOString().split("T")[0] : ""}
          onChange={(e) => {
            if (e.target.value) {
              const newEnd = new Date(e.target.value);
              if (!isNaN(newEnd.getTime())) {
                onChange([start, newEnd] as [Date, Date]);
              }
            } else {
              onChange([start, undefined] as any);
            }
            onHideWarning(); // Hide warning when user changes dates
          }}
          className="h-9 bg-background/80 border-border/50 focus-visible:border-primary/50 transition-colors"
        />
      </div>
      {showDateWarning && (!start || !end) && (
        <div className="text-xs text-amber-600 dark:text-amber-400 mt-2">
          {translate("filters.bothDatesRequired")}
        </div>
      )}
    </div>
  );
}
