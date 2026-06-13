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
  ShieldCheck,
  UserPlus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { Button } from "@workspace/ui/components/button";
import { Separator } from "@workspace/ui/components/separator";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import {
  canAccessDashboard,
  canApplyForGroupOwnership,
  canManageGroups,
  canReviewGroupApplications,
  hasAnyCapability,
} from "@/lib/auth/capabilities";

/**
 * Capabilities that populate the admin DASHBOARD section. A user only sees that
 * section if they hold at least one — so a pure Group Owner (who only has
 * dashboard.access for their Group Workspace) doesn't get an empty admin menu.
 */
const ADMIN_DASHBOARD_CAPABILITIES = [
  "questions.read",
  "question-types.read",
  "users.read",
  "roles.read",
  "capabilities.read",
  "submissions.read",
  "analytics.read",
  "settings.read",
  "settings.update",
  "group-applications.review",
  "groups.read",
];
import type { SupportedLocale } from "@workspace/i18n";

type Props = {
  /** Mobile drawer: open state */
  open?: boolean;
  onClose?: () => void;
};

function NavContent({ onClose }: { onClose?: () => void }) {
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

  const link = (href: string, label: string, Icon: React.ElementType, exact = false) => {
    const active = exact ? pathname === href : pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={onClose}
        className={cn(
          "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
          active
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <Icon className="size-4 shrink-0" />
        <span className="truncate">{label}</span>
      </Link>
    );
  };

  const isAuthed = status === "authenticated";
  const showDashboard =
    isAuthed &&
    canAccessDashboard(user) &&
    hasAnyCapability(user, ADMIN_DASHBOARD_CAPABILITIES);
  const showGroupOwner = isAuthed && canManageGroups(user);
  const showApplications = isAuthed && canReviewGroupApplications(user);
  const showBecomeOwner = isAuthed && canApplyForGroupOwnership(user);

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b px-5">
        <Link href={`/${locale}`} onClick={onClose} className="text-base font-semibold tracking-tight">
          {t("brand.name")}
        </Link>
        {onClose && (
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={onClose}>
            <X className="size-4" />
          </Button>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto space-y-0.5 px-3 py-4">
        {link(`/${locale}`, t("navigation.home"), Home, true)}
        {link(`/${locale}/take-quiz`, t("navigation.takeQuiz"), PlayCircle)}
        {isAuthed &&
          link(`/${locale}/my-quizzes`, t("navigation.myQuizzes"), ClipboardList)}
        {isAuthed &&
          link(`/${locale}/groups/join`, t("navigation.myGroups"), UsersRound)}
        {showBecomeOwner &&
          link(`/${locale}/groups/become-owner`, t("navigation.becomeOwner"), UserPlus)}

        {showGroupOwner && (
          <>
            <div className="pt-3 pb-1 px-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {t("navigation.groupWorkspace")}
              </p>
            </div>
            {link(`/${locale}/dashboard/groups/overview`, t("navigation.groupDashboard"), LayoutDashboard)}
            {link(`/${locale}/dashboard/groups`, t("navigation.manageGroups"), UsersRound, true)}
            {link(`/${locale}/dashboard/groups/submissions`, t("navigation.groupSubmissions"), ClipboardList)}
          </>
        )}

        {showDashboard && (
          <>
            <div className="pt-3 pb-1 px-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {t("navigation.dashboard")}
              </p>
            </div>
            {link(`/${locale}/dashboard`, t("navigation.dashboard"), LayoutDashboard, true)}
            {hasAnyCapability(user, ["questions.read", "question-types.read"]) &&
              link(`/${locale}/dashboard/questions`, t("dashboard.questionBankCard.title"), BookOpen)}
            {hasAnyCapability(user, ["users.read", "roles.read", "capabilities.read", "groups.read"]) &&
              link(`/${locale}/dashboard/iam`, t("dashboard.iamCard.title"), Users)}
            {showApplications &&
              link(`/${locale}/dashboard/group-applications`, t("navigation.groupApplications"), ShieldCheck)}
            {hasAnyCapability(user, ["submissions.read"]) &&
              link(`/${locale}/dashboard/submissions`, t("navigation.submissions"), ClipboardList)}
            {hasAnyCapability(user, ["analytics.read"]) &&
              link(`/${locale}/dashboard/analytics`, t("navigation.analytics"), BarChart2)}
            {hasAnyCapability(user, ["settings.read", "settings.update"]) &&
              link(`/${locale}/dashboard/settings`, t("navigation.settings"), Settings)}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="px-3 pb-4 space-y-1">
        <Separator className="mb-2" />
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
    </div>
  );
}

/**
 * AppSidebar — unified navigation for all pages.
 * Desktop: always-visible sidebar (w-60, border-e).
 * Mobile: hidden; appears as a slide-in drawer when open=true.
 */
export function AppSidebar({ open = false, onClose }: Props) {
  if (!open) return null;
  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} />
      {/* Drawer — same on all screen sizes */}
      <aside className="fixed inset-y-0 start-0 z-50 flex w-72 flex-col border-e bg-background shadow-xl">
        <NavContent onClose={onClose} />
      </aside>
    </>
  );
}
