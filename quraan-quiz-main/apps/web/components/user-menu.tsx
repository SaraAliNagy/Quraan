"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CircleUserRound, LogOut, UserPlus, UsersRound } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { useAuth } from "@/lib/auth/auth-context";
import { useDictionary } from "@/hooks/useDictionary";
import { canApplyForGroupOwnership } from "@/lib/auth/capabilities";
import type { SupportedLocale } from "@workspace/i18n";

export function UserMenu() {
  const { user, status, logout } = useAuth();
  const { t } = useDictionary();
  const params = useParams();
  const router = useRouter();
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

  if (status !== "authenticated" || !user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="rounded-full size-9 shrink-0"
          aria-label={user.name}
        >
          <CircleUserRound className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px]">
        <DropdownMenuLabel className="grid gap-0.5">
          <span className="truncate text-sm font-medium">{user.name}</span>
          <span className="text-muted-foreground truncate text-xs">
            {t("navigation.accountRole")}: {user.role?.name || "-"}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/${locale}/groups/join`}>
            <UsersRound className="size-4" />
            {t("navigation.myGroups")}
          </Link>
        </DropdownMenuItem>
        {canApplyForGroupOwnership(user) ? (
          <DropdownMenuItem asChild>
            <Link href={`/${locale}/groups/become-owner`}>
              <UserPlus className="size-4" />
              {t("navigation.becomeOwner")}
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={(e) => { e.preventDefault(); void handleLogout(); }}
          disabled={isLoggingOut}
        >
          <LogOut className="size-4" />
          {isLoggingOut ? t("navigation.loggingOut") : t("navigation.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
