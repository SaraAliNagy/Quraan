"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  BarChart2,
  BookOpen,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  PlayCircle,
  Settings,
  Users,
  X,
} from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { Button } from "@workspace/ui/components/button";
import { Separator } from "@workspace/ui/components/separator";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canAccessDashboard, hasAnyCapability } from "@/lib/auth/capabilities";
import type { SupportedLocale } from "@workspace/i18n";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function AppNavDrawer({ open, onClose }: Props) {
  const { t } = useDictionary();
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const { user, status, logout } = useAuth();
  const locale = (params?.lang as SupportedLocale) || "en";
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      router.push(`/${locale}`);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isActive = (href: string, exact = false) =>
    exact ? pathname === href : pathname.startsWith(href);

  const navLink = (href: string, label: string, Icon: React.ElementType, exact = false) => (
    <Link
      key={href}
      href={href}
      onClick={onClose}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        isActive(href, exact)
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span>{label}</span>
    </Link>
  );

  const showDashboard = status === "authenticated" && canAccessDashboard(user);

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} />

      {/* Drawer */}
      <aside className="fixed inset-y-0 start-0 z-50 flex w-72 flex-col border-e bg-background shadow-xl">
        {/* Header */}
        <div className="flex h-16 items-center justify-between border-b px-5">
          <Link href={`/${locale}`} onClick={onClose} className="text-base font-semibold tracking-tight">
            {t("brand.name")}
          </Link>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {/* Public navigation */}
          {navLink(`/${locale}`, t("navigation.home"), Home, true)}
          {navLink(`/${locale}/take-quiz`, t("navigation.takeQuiz"), PlayCircle)}
          {status === "authenticated" &&
            navLink(`/${locale}/my-quizzes`, t("navigation.myQuizzes"), ClipboardList)}

          {/* Dashboard navigation — admin only */}
          {showDashboard && (
            <>
              <div className="pt-3 pb-1 px-3">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {t("navigation.dashboard")}
                </p>
              </div>
              {navLink(`/${locale}/dashboard`, t("navigation.dashboard"), LayoutDashboard, true)}
              {hasAnyCapability(user, ["questions.read", "question-types.read"]) &&
                navLink(`/${locale}/dashboard/questions`, t("dashboard.questionBankCard.title"), BookOpen)}
              {hasAnyCapability(user, ["users.read", "roles.read", "capabilities.read"]) &&
                navLink(`/${locale}/dashboard/iam`, t("dashboard.iamCard.title"), Users)}
              {hasAnyCapability(user, ["submissions.read"]) &&
                navLink(`/${locale}/dashboard/submissions`, t("navigation.submissions"), ClipboardList)}
              {hasAnyCapability(user, ["analytics.read"]) &&
                navLink(`/${locale}/dashboard/analytics`, t("navigation.analytics"), BarChart2)}
              {hasAnyCapability(user, ["settings.read", "settings.update"]) &&
                navLink(`/${locale}/dashboard/settings`, t("navigation.settings"), Settings)}
            </>
          )}
        </nav>

        {/* Footer */}
        <div className="px-3 pb-4 space-y-1">
          <Separator className="mb-3" />
          {status === "authenticated" ? (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
            >
              <LogOut className="size-4 shrink-0" />
              {isLoggingOut ? t("navigation.loggingOut") : t("navigation.logout")}
            </Button>
          ) : (
            <Link
              href={`/${locale}/login`}
              onClick={onClose}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <LogIn className="size-4 shrink-0" />
              {t("navigation.login")}
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
