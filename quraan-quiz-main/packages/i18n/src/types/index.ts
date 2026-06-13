/**
 * i18n types used across apps.
 */
export type SupportedLocale = "en" | "ar";

export type DictionaryValue = string | Dictionary;

export interface Dictionary {
  [key: string]: DictionaryValue;
}
