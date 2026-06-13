"use client";

import * as React from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { useParams, usePathname } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeSwitcher } from "./theme-switcher";
import { UserMenu } from "./user-menu";
import { AppNavDrawer } from "./app-nav-drawer";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canAccessDashboard } from "@/lib/auth/capabilities";
import type { SupportedLocale } from "@workspace/i18n";

export function PublicHeader() {
  const { t } = useDictionary();
  const params = useParams();
  const { status, user } = useAuth();
  const locale = (params?.lang as SupportedLocale) || "en";
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const showDashboardLink = status === "authenticated" && canAccessDashboard(user);

  return (
    <>
      <AppNavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <header className="border-border/60 bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 md:px-6">
          {/* Hamburger — mobile only */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </Button>

          <Link href={`/${locale}`} className="text-lg font-semibold">
            {t("brand.name")}
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link href={`/${locale}`}>{t("navigation.home")}</Link>
            <Link href={`/${locale}/take-quiz`}>{t("navigation.takeQuiz")}</Link>
            {status === "authenticated" && (
              <Link href={`/${locale}/my-quizzes`}>{t("navigation.myQuizzes")}</Link>
            )}
            {showDashboardLink && (
              <Link href={`/${locale}/dashboard`}>{t("navigation.dashboard")}</Link>
            )}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            <LanguageSwitcher />
            {status === "authenticated" ? (
              <UserMenu />
            ) : status === "loading" || status === "idle" ? (
              <Button size="sm" variant="outline" disabled>
                {t("navigation.sessionLoading")}
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link href={`/${locale}/login?returnTo=${encodeURIComponent(pathname)}`}>{t("navigation.login")}</Link>
              </Button>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
