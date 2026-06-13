"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Users,
  Settings,
  LogOut,
  BarChart2,
  Home,
  PlayCircle,
  X,
} from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { Button } from "@workspace/ui/components/button";
import { Separator } from "@workspace/ui/components/separator";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { hasAnyCapability } from "@/lib/auth/capabilities";
import type { SupportedLocale } from "@workspace/i18n";
import { AppNavDrawer } from "@/components/app-nav-drawer";

type SidebarProps = {
  open?: boolean;
  onClose?: () => void;
};

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const { t } = useDictionary();
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuth();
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

  const navItems = [
    {
      href: `/${locale}/dashboard`,
      label: t("navigation.dashboard"),
      icon: LayoutDashboard,
      exact: true,
      visible: true,
    },
    {
      href: `/${locale}/dashboard/questions`,
      label: t("dashboard.questionBankCard.title"),
      icon: BookOpen,
      exact: false,
      visible: hasAnyCapability(user, ["questions.read", "question-types.read"]),
    },
    {
      href: `/${locale}/dashboard/iam`,
      label: t("dashboard.iamCard.title"),
      icon: Users,
      exact: false,
      visible: hasAnyCapability(user, [
        "users.read",
        "roles.read",
        "capabilities.read",
      ]),
    },
    {
      href: `/${locale}/dashboard/submissions`,
      label: t("navigation.submissions"),
      icon: ClipboardList,
      exact: false,
      visible: hasAnyCapability(user, ["submissions.read"]),
    },
    {
      href: `/${locale}/dashboard/analytics`,
      label: t("navigation.analytics"),
      icon: BarChart2,
      exact: false,
      visible: hasAnyCapability(user, ["analytics.read"]),
    },
    {
      href: `/${locale}/dashboard/settings`,
      label: t("navigation.settings"),
      icon: Settings,
      exact: false,
      visible: hasAnyCapability(user, ["settings.read", "settings.update"]),
    },
  ].filter((item) => item.visible);

  return (
    <div className="flex h-full w-full flex-col bg-background">
      <div className="flex h-16 items-center justify-between border-b px-5">
        <Link
          href={`/${locale}`}
          className="text-base font-semibold tracking-tight"
          onClick={onClose}
        >
          {t("brand.name")}
        </Link>
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-4">
        {navItems.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon className="size-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-4 space-y-3">
        {/* Quick links — visible on mobile only */}
        <div className="lg:hidden space-y-0.5">
          <Separator className="mb-2" />
          <Link
            href={`/${locale}`}
            onClick={onClose}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <Home className="size-4 shrink-0" />
            {t("navigation.home")}
          </Link>
          <Link
            href={`/${locale}/take-quiz`}
            onClick={onClose}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <PlayCircle className="size-4 shrink-0" />
            {t("navigation.takeQuiz")}
          </Link>
        </div>
        <Separator />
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
      </div>
    </div>
  );
}

export function DashboardSidebar({ open = false, onClose }: SidebarProps) {
  return (
    <>
      {/* Desktop: always-visible sidebar */}
      <aside className="hidden lg:flex h-full w-60 shrink-0 flex-col border-e">
        <SidebarContent />
      </aside>

      {/* Mobile: use the shared AppNavDrawer */}
      {open && <AppNavDrawer open={open} onClose={onClose ?? (() => {})} />}
    </>
  );
}
