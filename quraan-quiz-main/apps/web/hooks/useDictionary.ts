"use client";

/**
 * Client-side hook to access the current locale dictionary.
 */
import { useParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  getDictionary,
  getTranslation,
  getTranslationWithParams,
  type SupportedLocale,
  type Dictionary,
} from "@workspace/i18n";

/**
 * Custom hook to get translations for the current locale
 * @returns Object with translation functions
 */
export function useDictionary() {
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const dictionary = useMemo(() => getDictionary(locale), [locale]);

  /**
   * Get a simple translation
   * @param key - The dot notation key (e.g., 'common.hello')
   * @returns The translated string
   */
  const t = useCallback(
    (key: string): string => {
      return getTranslation(dictionary, key);
    },
    [dictionary],
  );

  /**
   * Get a translation with parameter interpolation
   * @param key - The dot notation key
   * @param params - Parameters to interpolate
   * @returns The translated and interpolated string
   */
  const tp = useCallback(
    (key: string, params: Record<string, string | number> = {}): string => {
      return getTranslationWithParams(dictionary, key, params);
    },
    [dictionary],
  );

  /**
   * Get the current dictionary
   * @returns The translation dictionary for current locale
   */
  const getCurrentDictionary = useCallback((): Dictionary => {
    return dictionary;
  }, [dictionary]);

  /**
   * Get the current locale
   * @returns The current locale code
   */
  const getCurrentLocale = useCallback((): SupportedLocale => {
    return locale;
  }, [locale]);

  return {
    t,
    tp,
    dictionary: getCurrentDictionary(),
    locale: getCurrentLocale(),
  };
}
