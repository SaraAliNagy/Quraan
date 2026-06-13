"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Home, Menu } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LanguageSwitcher } from "@/components/language-switcher";
import { UserMenu } from "@/components/user-menu";
import { useDictionary } from "@/hooks/useDictionary";
import type { SupportedLocale } from "@workspace/i18n";

type HeaderProps = {
  onMenuClick?: () => void;
};

export function DashboardHeader({ onMenuClick }: HeaderProps) {
  const { t } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-background px-4 lg:px-6">
      {/* Hamburger — mobile only */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </Button>

      {/* Right-side actions */}
      <div className="flex items-center gap-2 ms-auto">
        <Button asChild variant="outline" size="sm" className="gap-2 hidden sm:flex">
          <Link href={`/${locale}`}>
            <Home className="size-4" />
            {t("navigation.home")}
          </Link>
        </Button>
        <ThemeSwitcher />
        <LanguageSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}
