/**
 * Filter utility functions for data table filtering
 */

import { FilterValue, FilterType } from "../types";

/**
 * Parse filter value from string representation
 */
export function parseFilterValue(
  value: string,
  type: FilterType
): FilterValue | undefined {
  if (!value) return undefined;

  switch (type) {
    case "text":
      return value;

    case "select":
      if (value.includes(",")) {
        return value.split(",");
      }
      return value;

    case "number-range":
      if (value.includes("-")) {
        const parts = value.split("-");
        const min = Number(parts[0]);
        const max = Number(parts[1]);
        if (!isNaN(min) && !isNaN(max)) {
          return [min, max];
        }
      }
      return undefined;

    case "date-range":
      if (value.includes("_")) {
        const [start, end] = value.split("_");
        if (start && end) {
          return [new Date(start), new Date(end)];
        }
      }
      return undefined;

    case "boolean":
      return value === "true";

    default:
      return value;
  }
}

/**
 * Serialize filter value to string representation
 */
export function serializeFilterValue(value: FilterValue): string {
  if (Array.isArray(value)) {
    if (value.length === 2 && value[0] instanceof Date) {
      // Date range
      const [start, end] = value as [Date, Date];
      return `${start.toISOString().split("T")[0]}_${end.toISOString().split("T")[0]}`;
    } else if (value.length === 2 && typeof value[0] === "number") {
      // Number range
      const [min, max] = value as [number, number];
      return `${min}-${max}`;
    } else {
      // Array values
      return value.join(",");
    }
  } else if (typeof value === "boolean") {
    return value.toString();
  } else {
    return String(value);
  }
}

/**
 * Check if a filter value is empty
 */
export function isFilterValueEmpty(value: FilterValue): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * Get display label for filter value
 */
export function getFilterValueLabel(
  value: FilterValue,
  options?: Array<{ label: string; value: string }>
): string {
  if (isFilterValueEmpty(value)) return "";

  if (Array.isArray(value)) {
    if (value.length === 2 && value[0] instanceof Date) {
      // Date range
      const [start, end] = value as [Date, Date];
      return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`;
    } else if (value.length === 2 && typeof value[0] === "number") {
      // Number range
      const [min, max] = value as [number, number];
      return `${min} - ${max}`;
    } else {
      // Array values
      if (options) {
        return value
          .map((v) => {
            const option = options.find((opt) => opt.value === v);
            return option ? option.label : String(v);
          })
          .join(", ");
      }
      return value.join(", ");
    }
  } else if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  } else {
    // Single value
    if (options) {
      const option = options.find((opt) => opt.value === value);
      return option ? option.label : String(value);
    }
    return String(value);
  }
}

/**
 * Validate filter value based on type
 */
export function validateFilterValue(
  value: FilterValue,
  type: FilterType
): boolean {
  if (value === undefined || value === null) return true; // Empty is valid

  switch (type) {
    case "text":
      return typeof value === "string";

    case "select":
      return typeof value === "string" || Array.isArray(value);

    case "number-range":
      return (
        Array.isArray(value) &&
        value.length === 2 &&
        typeof value[0] === "number" &&
        typeof value[1] === "number" &&
        !isNaN(value[0]) &&
        !isNaN(value[1])
      );

    case "date-range":
      return (
        Array.isArray(value) &&
        value.length === 2 &&
        value[0] instanceof Date &&
        value[1] instanceof Date &&
        !isNaN(value[0].getTime()) &&
        !isNaN(value[1].getTime())
      );

    case "boolean":
      return typeof value === "boolean";

    default:
      return false;
  }
}
