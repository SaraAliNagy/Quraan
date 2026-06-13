import en from "./en.json";
import ar from "./ar.json";

/**
 * Locale dictionaries exported as a simple object map.
 */
export const dictionaries = {
  en,
  ar,
} as const;

export { en, ar };
