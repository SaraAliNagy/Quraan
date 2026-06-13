"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useParams } from "next/navigation";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { SupportedLocale } from "@workspace/i18n";

function AuthTopBar() {
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";

  return (
    <header className="flex h-14 items-center justify-between border-b bg-background/80 backdrop-blur px-4 sm:px-6">
      <Link
        href={`/${locale}`}
        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft className="size-4" />
        Mizan Alhofaz
      </Link>
      <div className="flex items-center gap-1">
        <ThemeSwitcher />
        <LanguageSwitcher />
      </div>
    </header>
  );
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <AuthTopBar />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
