import type { Dictionary } from "../types";

/**
 * Resolve a dot-notation key against a nested dictionary.
 */
const getValueAtPath = (
  dictionary: Dictionary,
  key: string
): string | undefined => {
  const segments = key.split(".");
  let current: Dictionary | string | undefined = dictionary;

  for (const segment of segments) {
    if (!current || typeof current !== "object" || !(segment in current)) {
      return undefined;
    }
    const next = (current as Dictionary)[segment];
    current = next as Dictionary | string | undefined;
  }

  return typeof current === "string" ? current : undefined;
};

/**
 * Interpolate {placeholders} in a translation string.
 */
const interpolate = (
  value: string,
  params: Record<string, string | number> = {}
): string => {
  return value.replace(/\{(\w+)\}/g, (match, key) => {
    if (Object.prototype.hasOwnProperty.call(params, key)) {
      return String(params[key]);
    }
    return match;
  });
};

/**
 * Get a translated string using dot-notation keys.
 */
export const getTranslation = (
  dictionary: Dictionary,
  key: string,
  fallback = key
): string => {
  return getValueAtPath(dictionary, key) ?? fallback;
};

/**
 * Get a translated string and interpolate parameters.
 */
export const getTranslationWithParams = (
  dictionary: Dictionary,
  key: string,
  params: Record<string, string | number> = {},
  fallback = key
): string => {
  const value = getValueAtPath(dictionary, key) ?? fallback;
  return interpolate(value, params);
};
