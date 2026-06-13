"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Award, ClipboardList, Trophy, UsersRound } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useJoinedGroupStats } from "@workspace/api-client";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import type { SupportedLocale } from "@workspace/i18n";

function Stat({
  label,
  value,
  icon: Icon,
  loading,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <p className="text-2xl font-bold">{value}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function GroupMemberStats({ groupId }: { groupId: string }) {
  const { t, tp } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const { status } = useAuth();
  const authenticated = status === "authenticated";

  const query = useJoinedGroupStats(groupId, { enabled: authenticated });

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

  const loading = query.isLoading;
  const data = query.data;

  if (query.isError) {
    return (
      <div className="grid gap-4">
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {t("groups.stats.notMember")}
          </CardContent>
        </Card>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href={`/${locale}/groups/join`}>{t("groups.stats.back")}</Link>
        </Button>
      </div>
    );
  }

  const rankText =
    data?.me.rank != null
      ? tp("groups.stats.rankValue", {
          rank: data.me.rank,
          total: data.me.rankOutOf,
        })
      : t("groups.stats.unranked");

  return (
    <div className="grid gap-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {loading ? t("groups.stats.title") : data?.group.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("groups.stats.subtitle")}
          </p>
          {!loading && data ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {t("groups.stats.owner")}: {data.group.ownerName}
            </p>
          ) : null}
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/${locale}/groups/join`}>{t("groups.stats.back")}</Link>
        </Button>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          {t("groups.stats.groupSection")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat
            label={t("groups.stats.members")}
            value={data?.group.memberCount ?? 0}
            icon={UsersRound}
            loading={loading}
          />
          <Stat
            label={t("groups.stats.totalSubmissions")}
            value={data?.group.totalSubmissions ?? 0}
            icon={ClipboardList}
            loading={loading}
          />
          <Stat
            label={t("groups.stats.groupAvg")}
            value={`${(data?.group.avgPercentage ?? 0).toFixed(1)}%`}
            icon={Award}
            loading={loading}
          />
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          {t("groups.stats.youSection")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label={t("groups.stats.mySubmissions")}
            value={data?.me.submissions ?? 0}
            icon={ClipboardList}
            loading={loading}
          />
          <Stat
            label={t("groups.stats.myAvg")}
            value={`${(data?.me.avgPercentage ?? 0).toFixed(1)}%`}
            icon={Award}
            loading={loading}
          />
          <Stat
            label={t("groups.stats.myBest")}
            value={`${(data?.me.bestPercentage ?? 0).toFixed(1)}%`}
            icon={Award}
            loading={loading}
          />
          <Stat
            label={t("groups.stats.myRank")}
            value={rankText}
            icon={Trophy}
            loading={loading}
          />
        </div>
      </div>
    </div>
  );
}
