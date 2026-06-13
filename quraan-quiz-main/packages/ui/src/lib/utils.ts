import { clsx, type ClassValue } from "clsx";
import { Country } from "react-phone-number-input";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Interface defining the structure for country-specific phone number validation
 */
interface CountryPhonePattern {
  /** Regular expression pattern for the phone number format */
  pattern: string;
  /** Error message to display when the pattern doesn't match */
  errorMessage: string;
}

/**
 * Map of country-specific phone number validation patterns
 * Keys are ISO 3166-1 alpha-2 country codes
 * @see https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2
 */
export const COUNTRY_PHONE_PATTERNS: Record<Country, CountryPhonePattern> = {
  EG: {
    pattern: "^(\\+201|01|00201)[0-2,5]{1}[0-9]{8}",
    errorMessage: "رقم الهاتف المصري غير صالح.",
  },
  SA: {
    pattern: "^(\\+966|0)?5[0-9]{8}$",
    errorMessage: "رقم الهاتف السعودي غير صالح.",
  },
} as Record<Country, CountryPhonePattern>;

/**
 * Default country code for phone number inputs across the application
 * Uses ISO 3166-1 alpha-2 format
 * @see https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2
 */
export const DEFAULT_PHONE_COUNTRY: Country = "EG"; // Egypt

export const TEST = "test";
