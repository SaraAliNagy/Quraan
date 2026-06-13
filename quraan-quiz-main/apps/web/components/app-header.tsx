"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { useParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { ThemeSwitcher } from "./theme-switcher";
import { LanguageSwitcher } from "./language-switcher";
import { UserMenu } from "./user-menu";
import { useAuth } from "@/lib/auth/auth-context";
import { useDictionary } from "@/hooks/useDictionary";
import { useScrollHide } from "@/hooks/useScrollHide";
import type { SupportedLocale } from "@workspace/i18n";

type Props = {
  onMenuClick: () => void;
};

export function AppHeader({ onMenuClick }: Props) {
  const { status } = useAuth();
  const { t } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const hidden = useScrollHide();

  return (
    <header
      className={[
        "fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-2 border-b bg-background/95 backdrop-blur px-4 transition-transform duration-300",
        hidden ? "-translate-y-full" : "translate-y-0",
      ].join(" ")}
    >
      {/* Hamburger */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>

        {/* Logo / brand */}
        <Link
          href={`/${locale}`}
          className="text-sm font-semibold tracking-tight hover:opacity-80 transition-opacity"
        >
          {t("brand.name")}
        </Link>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2">
        <ThemeSwitcher />
        <LanguageSwitcher />
        {status === "authenticated" ? (
          <UserMenu />
        ) : status === "unauthenticated" ? (
          <Button asChild size="sm">
            <Link href={`/${locale}/login`}>{t("navigation.login")}</Link>
          </Button>
        ) : null}
      </div>
    </header>
  );
}
