"use client";

/**
 * Locale-aware Link that prefixes routes with the active locale.
 */
import Link from "next/link";
import { useParams } from "next/navigation";
import type { ComponentProps } from "react";
import type { SupportedLocale } from "@workspace/i18n";

type LocaleLinkProps = ComponentProps<typeof Link> & {
  locale?: SupportedLocale;
};

export function LocaleLink({ href, locale, ...props }: LocaleLinkProps) {
  const params = useParams();
  const resolvedLocale =
    locale ?? ((params?.lang as SupportedLocale) || "en");

  if (typeof href !== "string") {
    return <Link href={href} {...props} />;
  }

  if (href.startsWith("http")) {
    return <Link href={href} {...props} />;
  }

  const normalized = href.startsWith("/") ? href : `/${href}`;
  const withLocale = `/${resolvedLocale}${normalized === "/" ? "" : normalized}`;

  return <Link href={withLocale} {...props} />;
}
