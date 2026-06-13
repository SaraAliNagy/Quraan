/**
 * Server-side translation helpers for App Router layouts/pages.
 */
import { cookies } from "next/headers";
import { getDictionary, type SupportedLocale } from "@workspace/i18n";
import { SUPPORTED_LOCALES } from "./language-utils";

export const getServerLocale = async (
  fallback: SupportedLocale = "en"
): Promise<SupportedLocale> => {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get("NEXT_LOCALE")?.value;
  if (cookieLocale && SUPPORTED_LOCALES.includes(cookieLocale as SupportedLocale)) {
    return cookieLocale as SupportedLocale;
  }
  return fallback;
};

export const getServerDictionary = async (locale?: SupportedLocale) => {
  const resolvedLocale = locale ?? (await getServerLocale());
  return getDictionary(resolvedLocale);
};
