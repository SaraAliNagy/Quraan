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
import { Label } from "@workspace/ui/components/label";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import {
  useAcceptGroupRequest,
  useAddGroupMember,
  useGenerateGroupInvite,
  useGroup,
  useGroupMemberInsights,
  useGroupMembers,
  useGroupRequests,
  useRejectGroupRequest,
  useRemoveGroupMember,
} from "@workspace/api-client";
import type { GroupMembership } from "@workspace/types";
import { formatDate } from "@/lib/date-utils";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canManageGroups } from "@/lib/auth/capabilities";
import type { SupportedLocale } from "@workspace/i18n";

export function GroupMembersManager({ groupId }: { groupId: string }) {
  const { t } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const { user } = useAuth();
  const canManage = canManageGroups(user);

  const group = useGroup(groupId, { enabled: canManage });
  const members = useGroupMembers(groupId, { enabled: canManage });
  const requests = useGroupRequests(groupId, { enabled: canManage });
  const addMember = useAddGroupMember(groupId);
  const removeMember = useRemoveGroupMember(groupId);
  const acceptRequest = useAcceptGroupRequest(groupId);
  const rejectRequest = useRejectGroupRequest(groupId);

  const [identifier, setIdentifier] = React.useState("");
  const [addError, setAddError] = React.useState<string | null>(null);
  const [insightUserId, setInsightUserId] = React.useState<string | null>(null);

  if (!canManage) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          {t("groups.manage.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setAddError(null);
    addMember.mutate(
      { identifier: identifier.trim() },
      {
        onSuccess: () => setIdentifier(""),
        onError: () => setAddError(t("groups.members.loadError")),
      },
    );
  };

  const onRemove = (userId: string) => {
    if (window.confirm(t("groups.members.removeConfirm"))) {
      removeMember.mutate(userId);
    }
  };

  const memberList = members.data ?? [];
  const requestList = requests.data ?? [];

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {group.data?.name ?? t("groups.members.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("groups.members.subtitle")}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/${locale}/dashboard/groups`}>
            {t("groups.members.back")}
          </Link>
        </Button>
      </div>

      <InviteLinkCard
        groupId={groupId}
        inviteCode={group.data?.inviteCode ?? null}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t("groups.members.addTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onAdd} className="flex flex-wrap items-end gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="identifier">
                {t("groups.members.identifierLabel")}
              </Label>
              <Input
                id="identifier"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t("groups.members.identifierPlaceholder")}
                className="w-72"
              />
            </div>
            <Button type="submit" disabled={addMember.isPending}>
              {addMember.isPending
                ? t("groups.members.adding")
                : t("groups.members.add")}
            </Button>
            {addError ? (
              <span className="text-sm text-destructive">{addError}</span>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t("groups.members.requestsTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {requests.isLoading ? (
            <Skeleton className="h-12 w-full" />
          ) : requestList.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("groups.members.emptyRequests")}
            </p>
          ) : (
            requestList.map((m) => (
              <MemberRow key={m.id} membership={m}>
                <Button
                  size="sm"
                  onClick={() => acceptRequest.mutate(m.id)}
                  disabled={acceptRequest.isPending}
                >
                  {t("groups.members.accept")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => rejectRequest.mutate(m.id)}
                  disabled={rejectRequest.isPending}
                >
                  {t("groups.members.reject")}
                </Button>
              </MemberRow>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t("groups.members.activeTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {members.isLoading ? (
            <Skeleton className="h-12 w-full" />
          ) : memberList.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("groups.members.emptyMembers")}
            </p>
          ) : (
            memberList.map((m) => (
              <MemberRow
                key={m.id}
                membership={m}
                joinedLabel={t("groups.members.joinDate")}
                joinedText={formatDate(
                  m.createdAt,
                  locale === "ar" ? "ar" : "en",
                )}
                onSelect={() => setInsightUserId(m.user.id)}
              >
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setInsightUserId(m.user.id)}
                >
                  {t("groups.members.viewInsights")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => onRemove(m.user.id)}
                  disabled={removeMember.isPending}
                >
                  {t("groups.members.remove")}
                </Button>
              </MemberRow>
            ))
          )}
        </CardContent>
      </Card>

      <MemberInsightsDialog
        groupId={groupId}
        userId={insightUserId}
        onClose={() => setInsightUserId(null)}
      />
    </div>
  );
}

function MemberRow({
  membership,
  children,
  joinedLabel,
  joinedText,
  onSelect,
}: {
  membership: GroupMembership;
  children: React.ReactNode;
  joinedLabel?: string;
  joinedText?: string;
  onSelect?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border p-3">
      <button
        type="button"
        onClick={onSelect}
        disabled={!onSelect}
        className="grid gap-0.5 text-start enabled:hover:opacity-80 disabled:cursor-default"
      >
        <span className="inline-flex items-center gap-1.5 text-sm font-medium">
          {membership.user.country ? (
            <img
              src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${membership.user.country}.svg`}
              alt={membership.user.country}
              className="h-3.5 w-5 rounded-sm object-cover"
            />
          ) : null}
          {membership.user.name}
        </span>
        <span className="text-xs text-muted-foreground">
          {membership.user.email}
        </span>
        {joinedLabel && joinedText ? (
          <span className="text-xs text-muted-foreground">
            {joinedLabel}: {joinedText}
          </span>
        ) : null}
      </button>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

function MemberInsightsDialog({
  groupId,
  userId,
  onClose,
}: {
  groupId: string;
  userId: string | null;
  onClose: () => void;
}) {
  const { t, locale } = useDictionary();
  const insights = useGroupMemberInsights(groupId, userId, {
    enabled: !!userId,
  });
  const data = insights.data;

  return (
    <Dialog open={!!userId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("groups.members.insightsTitle")}</DialogTitle>
        </DialogHeader>
        {insights.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : insights.isError || !data ? (
          <p className="text-sm text-destructive">
            {t("groups.members.insightsLoadError")}
          </p>
        ) : (
          <div className="grid gap-4">
            <div>
              <p className="text-sm font-medium">{data.user?.name}</p>
              <p className="text-xs text-muted-foreground">{data.user?.email}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={t("groups.members.insightsTotal")} value={data.totalSubmissions} />
              <Stat
                label={t("groups.members.insightsAvg")}
                value={`${data.avgPercentage.toFixed(1)}%`}
              />
              <Stat
                label={t("groups.members.insightsBest")}
                value={`${data.bestPercentage.toFixed(1)}%`}
              />
              <Stat
                label={t("groups.members.insightsLast")}
                value={
                  data.lastSubmittedAt
                    ? formatDate(data.lastSubmittedAt, locale === "ar" ? "ar" : "en")
                    : t("groups.members.never")
                }
              />
            </div>
            <div className="grid gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {t("groups.members.insightsRecent")}
              </span>
              {data.recent.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("groups.members.insightsNone")}
                </p>
              ) : (
                data.recent.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                  >
                    <span className="text-muted-foreground">
                      {formatDate(r.submittedAt, locale === "ar" ? "ar" : "en")}
                    </span>
                    <span className="font-medium">
                      {r.score ?? 0} / {r.totalQuestions} ·{" "}
                      <span className="text-primary">
                        {(r.percentage ?? 0).toFixed(1)}%
                      </span>
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="grid gap-0.5 rounded-md border p-2">
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
        {label}
      </span>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}

function InviteLinkCard({
  groupId,
  inviteCode,
}: {
  groupId: string;
  inviteCode: string | null;
}) {
  const { t } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const generate = useGenerateGroupInvite(groupId);
  const [copied, setCopied] = React.useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const link = inviteCode
    ? `${origin}/${locale}/groups/invite/${inviteCode}`
    : "";

  const onCopy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable; ignore.
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t("groups.ownerInvite.title")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("groups.ownerInvite.description")}
        </p>
      </CardHeader>
      <CardContent className="grid gap-3">
        {inviteCode ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Input readOnly value={link} className="w-full max-w-lg" />
              <Button type="button" variant="outline" size="sm" onClick={onCopy}>
                {copied
                  ? t("groups.ownerInvite.copied")
                  : t("groups.ownerInvite.copy")}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => generate.mutate()}
                disabled={generate.isPending}
              >
                {t("groups.ownerInvite.regenerate")}
              </Button>
              <span className="text-xs text-muted-foreground">
                {t("groups.ownerInvite.regenerateNote")}
              </span>
            </div>
          </>
        ) : (
          <div className="grid gap-2">
            <p className="text-sm text-muted-foreground">
              {t("groups.ownerInvite.none")}
            </p>
            <Button
              type="button"
              className="w-fit"
              onClick={() => generate.mutate()}
              disabled={generate.isPending}
            >
              {t("groups.ownerInvite.generate")}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
