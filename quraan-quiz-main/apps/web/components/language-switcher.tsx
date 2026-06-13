"use client";

/**
 * Locale switcher that keeps the current route segment.
 * Update locale labels/flags here when adding languages.
 */
import * as React from "react";
import { SA, US } from "country-flag-icons/react/3x2";
import Cookies from "js-cookie";
import { useParams, usePathname, useRouter } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import type { SupportedLocale } from "@workspace/i18n";
import { SUPPORTED_LOCALES } from "@/lib/language-utils";

const LOCALE_COOKIE = "NEXT_LOCALE";

const LOCALE_META: Record<
  SupportedLocale,
  { label: string; short: string; Flag: React.ComponentType<{ className?: string }> }
> = {
  en: { label: "English", short: "EN", Flag: US },
  ar: { label: "العربية", short: "AR", Flag: SA },
};

export function LanguageSwitcher() {
  const params = useParams();
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const currentLocale = (params?.lang as SupportedLocale) || "en";
  const activeMeta = LOCALE_META[currentLocale] ?? LOCALE_META.en;

  const localePattern = new RegExp(
    `^/(${SUPPORTED_LOCALES.join("|")})(?=/|$)`
  );

  const switchLocale = (locale: SupportedLocale) => {
    const stripped = pathname.replace(localePattern, "");
    const target = `/${locale}${stripped === "" ? "" : stripped}`;
    Cookies.set(LOCALE_COOKIE, locale);
    router.push(target);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <activeMeta.Flag className="h-4 w-6 rounded-sm" />
          <span className="text-sm font-medium">{activeMeta.short}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        {SUPPORTED_LOCALES.map((locale) => {
          const meta = LOCALE_META[locale];
          return (
            <DropdownMenuItem
              key={locale}
              onSelect={(event) => {
                event.preventDefault();
                switchLocale(locale);
              }}
              className="gap-2"
            >
              <meta.Flag className="h-4 w-6 rounded-sm" />
              <span className="flex-1">{meta.label}</span>
              <span className="text-xs text-muted-foreground">{meta.short}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
