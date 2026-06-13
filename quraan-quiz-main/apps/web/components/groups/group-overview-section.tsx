"use client";

import * as React from "react";
import {
  Activity,
  ClipboardList,
  UsersRound,
  Award,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { SimpleLineChart } from "@workspace/ui/components/analytics-charts";
import { useGroupDashboardOverview } from "@workspace/api-client";
import type { GroupDashboardOverview } from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canManageGroups } from "@/lib/auth/capabilities";

/**
 * Build a single Recharts dataset (one row per day for the last `days`) where
 * each group contributes its own numeric series keyed by group id — so the
 * line chart draws one differently-coloured line per group.
 */
function buildPerGroupSeries(
  groups: GroupDashboardOverview["groups"],
  days = 30,
): Array<Record<string, string | number>> {
  const byGroupDate = new Map<string, number>();
  for (const g of groups) {
    for (const point of g.daily) {
      byGroupDate.set(`${g.id}|${point.date}`, point.count);
    }
  }
  const rows: Array<Record<string, string | number>> = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const row: Record<string, string | number> = { date: iso.slice(5) };
    for (const g of groups) {
      row[g.id] = byGroupDate.get(`${g.id}|${iso}`) ?? 0;
    }
    rows.push(row);
  }
  return rows;
}

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  loading,
}: {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <p className="text-2xl font-bold">{value}</p>
        )}
        {sub && !loading ? (
          <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function GroupOverviewSection() {
  const { t } = useDictionary();
  const { user } = useAuth();
  const canManage = canManageGroups(user);

  const query = useGroupDashboardOverview({ enabled: canManage });

  if (!canManage) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          {t("groups.dashboard.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const data = query.data;
  const loading = query.isLoading;
  const groupsSeries = data?.groups ?? [];
  const perGroupData = buildPerGroupSeries(groupsSeries, 30);
  const groupLines = groupsSeries.map((g) => ({ key: g.id, label: g.name }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">{t("groups.dashboard.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("groups.dashboard.subtitle")}
        </p>
      </div>

      {query.isError ? (
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {t("groups.dashboard.loadError")}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title={t("groups.dashboard.groups")}
              value={data?.groupCount ?? 0}
              icon={UsersRound}
              loading={loading}
            />
            <StatCard
              title={t("groups.dashboard.members")}
              value={data?.memberCount ?? 0}
              icon={UsersRound}
              loading={loading}
            />
            <StatCard
              title={t("groups.dashboard.submissions")}
              value={data?.submissions.total ?? 0}
              sub={`${t("groups.dashboard.thisWeek")}: ${data?.submissions.thisWeek ?? 0}`}
              icon={ClipboardList}
              loading={loading}
            />
            <StatCard
              title={t("groups.dashboard.avgScore")}
              value={`${(data?.submissions.avgPercentage ?? 0).toFixed(1)}%`}
              sub={`${t("groups.dashboard.passing")}: ${data?.submissions.passing ?? 0}`}
              icon={Award}
              loading={loading}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="size-4 text-muted-foreground" />
                {t("groups.dashboard.perGroupTrend")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-[260px] w-full" />
              ) : groupLines.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  {t("groups.dashboard.noGroups")}
                </p>
              ) : (
                <SimpleLineChart
                  data={perGroupData}
                  xKey="date"
                  lines={groupLines}
                />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
