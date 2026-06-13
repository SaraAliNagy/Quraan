"use client";

/**
 * Resolve the language to send to API localization-aware endpoints.
 */
import Cookies from "js-cookie";
import { isSupportedLocale } from "./language-utils";
import type { SupportedLocale } from "@workspace/i18n";

const LOCALE_COOKIE_KEY = "NEXT_LOCALE";
const DEFAULT_LANGUAGE: SupportedLocale = "en";

const normalizeLocale = (value: string | null | undefined): string | null => {
  if (!value) return null;
  return value.split("-")[0]?.toLowerCase() ?? null;
};

export const getApiLanguage = (): SupportedLocale => {
  const cookieLocale = normalizeLocale(Cookies.get(LOCALE_COOKIE_KEY));
  if (cookieLocale && isSupportedLocale(cookieLocale)) {
    return cookieLocale;
  }

  const documentLocale =
    typeof document === "undefined"
      ? null
      : normalizeLocale(document.documentElement.lang);

  if (documentLocale && isSupportedLocale(documentLocale)) {
    return documentLocale;
  }

  return DEFAULT_LANGUAGE;
};
