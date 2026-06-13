import { TranslationFunction } from "../types";

/**
 * Fallback translations for data-table components when no translation function is provided
 */
const FALLBACK_TRANSLATIONS: Record<string, string> = {
  "search.placeholder": "Search...",
  "search.ariaLabel": "Search table",
  "empty.title": "No results found",
  "empty.description": "Try adjusting your search or filters",
  "actions.header": "Actions",
  "actions.openMenu": "Open menu",
  "selection.selectAll": "Select all rows",
  "selection.selectRow": "Select row {index}",
  "selection.selectedCount": "{count} of {total} row(s) selected",
  "pagination.rowsPerPage": "Rows per page",
  "pagination.pageInfo": "Page {current} of {total}",
  "pagination.goToPage": "Go to page {page}",
  "filters.removeFilter": "Remove {columnId} filter",
  "filters.sortBy": "Sort by {title} {direction}",
  "filters.filterAria": "Filter {label}",
  "filters.apply": "Apply",
  "filters.clear": "Clear",
  "filters.searchOptions": "Search options...",
  "filters.min": "Min",
  "filters.max": "Max",
  "filters.startDate": "Start date",
  "filters.endDate": "End date",
  "view.view": "View",
  "view.toggleColumns": "Toggle columns",
  "export.export": "Export",
  "export.exportAs": "Export as",
  "export.formats.csv": "CSV",
  "export.formats.excel": "Excel",
  "export.formats.pdf": "PDF",
  "export.formats.json": "JSON",
  "refresh.ariaLabel": "Refresh table data",
  "directions.ascending": "ascending",
  "directions.descending": "descending",
  "directions.clear": "clear sorting",
  "archived.toggle": "Show archived",
  "archived.restore": "Restore",
};

/**
 * Creates a translate function for data-table internationalization
 * @param t - Optional translation function
 * @returns A translate function that handles keys and parameter interpolation
 */
export function createTranslate(t?: TranslationFunction) {
  return (key: string, params?: Record<string, string | number>) => {
    let translated = t
      ? t(`data-table.${key}`)
      : FALLBACK_TRANSLATIONS[key] || key;
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        translated = translated.replace(new RegExp(`{${k}}`, "g"), String(v));
      });
    }
    return translated;
  };
}
