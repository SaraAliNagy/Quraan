"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Badge } from "@workspace/ui/components/badge";
import {
  toApiError,
  useJoinByInvite,
  useLeaveGroup,
  useMyMemberships,
} from "@workspace/api-client";
import type { MyMembership } from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import type { SupportedLocale } from "@workspace/i18n";

/** Accepts a full invite URL (…/groups/invite/<code>) or a bare code. */
function extractInviteCode(raw: string): string {
  const value = raw.trim();
  const marker = "/invite/";
  const idx = value.indexOf(marker);
  if (idx >= 0) {
    const rest = value.slice(idx + marker.length);
    return rest.split(/[/?#]/)[0] ?? "";
  }
  return value;
}

export function JoinGroups() {
  const { t } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const { status } = useAuth();
  const authenticated = status === "authenticated";

  const [inviteInput, setInviteInput] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const memberships = useMyMemberships({ enabled: authenticated });
  const joinByInvite = useJoinByInvite();
  const leaveMutation = useLeaveGroup();

  if (!authenticated) {
    return (
      <Card>
        <CardContent className="grid gap-3 py-6 text-sm text-muted-foreground">
          <p>{t("groups.join.loginRequired")}</p>
          <Button asChild className="w-fit">
            <Link href={`/${locale}/login`}>{t("navigation.login")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const myMemberships = memberships.data ?? [];

  const onJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractInviteCode(inviteInput);
    if (!code) return;
    setError(null);
    joinByInvite.mutate(code, {
      onSuccess: () => {
        setInviteInput("");
        void memberships.refetch();
      },
      onError: (err) => {
        const apiError = toApiError(err);
        setError(apiError.message || t("groups.join.inviteInvalid"));
      },
    });
  };

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("groups.join.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("groups.join.subtitle")}
        </p>
      </div>

      {memberships.isLoading ? null : myMemberships.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t("groups.join.myMemberships")}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {myMemberships.map((m) => (
              <MembershipRow
                key={m.id}
                membership={m}
                onLeave={() => leaveMutation.mutate(m.group)}
                leaving={leaveMutation.isPending}
                activeLabel={t("groups.join.statusActive")}
                pendingLabel={t("groups.join.statusPending")}
                ownerLabel={t("groups.join.owner")}
                statsHref={
                  m.membershipStatus === "active"
                    ? `/${locale}/groups/${m.group}/stats`
                    : undefined
                }
                statsLabel={t("groups.stats.view")}
                leaveLabel={
                  m.membershipStatus === "pending"
                    ? t("groups.join.cancelRequest")
                    : t("groups.join.leave")
                }
              />
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            {t("groups.join.noMemberships")}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t("groups.join.inviteTitle")}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {t("groups.join.inviteHint")}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={onJoin} className="flex flex-wrap items-start gap-2">
            <Input
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
              placeholder={t("groups.join.invitePlaceholder")}
              className="w-full max-w-md"
            />
            <Button
              type="submit"
              disabled={!inviteInput.trim() || joinByInvite.isPending}
            >
              {joinByInvite.isPending
                ? t("groups.join.joining")
                : t("groups.join.joinViaInvite")}
            </Button>
            {error ? (
              <p className="w-full text-sm text-destructive">{error}</p>
            ) : null}
            {joinByInvite.isSuccess && !error ? (
              <p className="w-full text-sm text-primary">
                {t("groups.join.joinSuccessMsg")}
              </p>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function MembershipRow({
  membership,
  onLeave,
  leaving,
  activeLabel,
  pendingLabel,
  ownerLabel,
  leaveLabel,
  statsHref,
  statsLabel,
}: {
  membership: MyMembership;
  onLeave: () => void;
  leaving: boolean;
  activeLabel: string;
  pendingLabel: string;
  ownerLabel: string;
  leaveLabel: string;
  statsHref?: string;
  statsLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border p-3">
      <div className="grid gap-0.5">
        <span className="text-sm font-medium">{membership.groupName}</span>
        <span className="text-xs text-muted-foreground">
          {ownerLabel}: {membership.ownerName}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Badge
          variant={membership.membershipStatus === "active" ? "secondary" : "outline"}
        >
          {membership.membershipStatus === "active" ? activeLabel : pendingLabel}
        </Badge>
        {statsHref ? (
          <Button asChild size="sm" variant="outline">
            <Link href={statsHref}>{statsLabel}</Link>
          </Button>
        ) : null}
        <Button size="sm" variant="ghost" onClick={onLeave} disabled={leaving}>
          {leaveLabel}
        </Button>
      </div>
    </div>
  );
}
