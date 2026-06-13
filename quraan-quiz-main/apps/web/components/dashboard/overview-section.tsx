"use client";

import * as React from "react";
import {
  Users,
  ClipboardList,
  BookOpen,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  SimpleBarChart,
  SimpleLineChart,
} from "@workspace/ui/components/analytics-charts";
import { useAnalyticsOverview } from "@workspace/api-client";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { hasAnyCapability } from "@/lib/auth/capabilities";
import { fillDailyGaps } from "@/lib/chart-utils";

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
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <p className="text-2xl font-bold">{value}</p>
        )}
        {sub && !loading && (
          <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
        )}
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  children,
  loading,
}: {
  title: string;
  children: React.ReactNode;
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-56 w-full" /> : children}
      </CardContent>
    </Card>
  );
}

export function OverviewSection() {
  const { t } = useDictionary();
  const { user } = useAuth();
  const canRead = hasAnyCapability(user, ["analytics.read"]);

  const { data, isLoading } = useAnalyticsOverview({ enabled: canRead });

  if (!canRead) return null;

  const loginData = fillDailyGaps(
    (data?.dailyLogins ?? []).map((d) => ({ date: d.date, count: d.count })),
    30,
  );

  const countryData = (data?.topCountries ?? []).map((c) => ({
    country: c.country,
    count: c.count,
  }));

  const dailyVisitsData = fillDailyGaps(
    (data?.dailyVisits ?? []).map((v) => ({ date: v.date, count: v.count })),
    30,
  ).map((d) => ({ ...d, count: d.count === 0 ? null : d.count }));

  return (
    <div className="space-y-4">
      {/* KPI stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("analytics.overview.totalUsers")}
          value={data?.users.total ?? 0}
          sub={`${t("analytics.overview.newToday")}: ${data?.users.newToday ?? 0}  •  ${t("analytics.overview.newThisWeek")}: ${data?.users.newThisWeek ?? 0}`}
          icon={Users}
          loading={isLoading}
        />
        <StatCard
          title={t("analytics.overview.activeUsers")}
          value={data?.users.active ?? 0}
          icon={Activity}
          loading={isLoading}
        />
        <StatCard
          title={t("analytics.overview.totalSubmissions")}
          value={data?.submissions.total ?? 0}
          sub={`${t("analytics.overview.submissionsToday")}: ${data?.submissions.today ?? 0}  •  ${t("analytics.overview.submissionsThisWeek")}: ${data?.submissions.thisWeek ?? 0}`}
          icon={ClipboardList}
          loading={isLoading}
        />
        <StatCard
          title={t("analytics.overview.totalQuestions")}
          value={data?.questions.total ?? 0}
          icon={BookOpen}
          loading={isLoading}
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={t("analytics.overview.dailyLogins")} loading={isLoading}>
          <SimpleBarChart
            data={loginData}
            xKey="date"
            valueKey="count"
            height={224}
            color="hsl(221 83% 53%)"
          />
        </ChartCard>
        <ChartCard title={t("analytics.overview.usersByCountry")} loading={isLoading}>
          <SimpleBarChart
            data={countryData}
            xKey="country"
            valueKey="count"
            height={224}
            color="hsl(142 71% 45%)"
          />
        </ChartCard>
      </div>

      {/* Website visits + Visits by country */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={t("analytics.overview.dailyVisits")} loading={isLoading}>
          <SimpleLineChart
            data={dailyVisitsData}
            xKey="date"
            lines={[{ key: "count", label: t("analytics.overview.visits"), color: "hsl(270 67% 47%)" }]}
            height={224}
          />
        </ChartCard>
        <ChartCard title={t("analytics.overview.visitsByCountry")} loading={isLoading}>
          <SimpleBarChart
            data={(data?.visitsByCountry ?? []).map((c) => ({ country: c.country, count: c.count }))}
            xKey="country"
            valueKey="count"
            height={224}
            color="hsl(270 67% 47%)"
          />
        </ChartCard>
      </div>

    </div>
  );
}
