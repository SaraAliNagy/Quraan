/**
 * Date formatting utilities.
 *
 * Dates are displayed in the visitor's browser/OS timezone so that every
 * user sees times relative to their own clock.
 */

/**
 * Format a date/string value as a locale date-time string using the
 * browser's local timezone.
 *
 * @param value  A Date object, ISO string, or timestamp number.
 * @param locale BCP-47 locale tag, e.g. "en" or "ar".
 * @returns      Human-readable date-time string, or "-" if value is falsy.
 */
export function formatDate(
  value: Date | string | number | null | undefined,
  locale: string,
): string {
  if (!value) return "-";
  // No timeZone option — intentionally uses the browser's local timezone.
  return new Date(value).toLocaleString(locale);
}
