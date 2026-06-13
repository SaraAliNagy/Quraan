"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useDictionary } from "@/hooks/useDictionary";
import type { SupportedLocale } from "@workspace/i18n";

export function PublicFooter() {
  const { t, tp } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const year = new Date().getFullYear();

  return (
    <footer className="border-border/60 border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <span>{t("footer.tagline")}</span>
        <div className="flex items-center gap-4 flex-wrap">
          <Link href={`/${locale}/privacy`} className="hover:text-foreground transition-colors">
            {t("footer.privacy")}
          </Link>
          <Link href={`/${locale}/terms`} className="hover:text-foreground transition-colors">
            {t("footer.terms")}
          </Link>
          <span>{tp("footer.rights", { year })}</span>
        </div>
      </div>
    </footer>
  );
}
