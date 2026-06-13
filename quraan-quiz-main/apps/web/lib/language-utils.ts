/**
 * Locale utilities shared by layouts and components.
 */
import type { SupportedLocale } from "@workspace/i18n";

export const SUPPORTED_LOCALES: SupportedLocale[] = ["en", "ar"];
export const RTL_LOCALES: SupportedLocale[] = ["ar"];

export const isSupportedLocale = (value: string): value is SupportedLocale => {
  return SUPPORTED_LOCALES.includes(value as SupportedLocale);
};

export const getLocaleDirection = (
  locale: SupportedLocale
): "ltr" | "rtl" => {
  return RTL_LOCALES.includes(locale) ? "rtl" : "ltr";
};
