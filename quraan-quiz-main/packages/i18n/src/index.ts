import { dictionaries } from "./dictionaries";
import type { Dictionary, SupportedLocale } from "./types";
import { getTranslation, getTranslationWithParams } from "./utils";

/**
 * Supported locales for the template. Update when adding languages.
 */
export const SUPPORTED_LOCALES = Object.keys(dictionaries) as SupportedLocale[];

/**
 * Default locale when none is specified.
 */
export const DEFAULT_LOCALE: SupportedLocale = "en";

/**
 * Retrieve a dictionary by locale, falling back to the default.
 */
export const getDictionary = (locale: SupportedLocale): Dictionary => {
  return (dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE]) as Dictionary;
};

export { dictionaries, getTranslation, getTranslationWithParams };
export type { Dictionary, SupportedLocale };
