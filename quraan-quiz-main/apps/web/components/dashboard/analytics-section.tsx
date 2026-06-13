"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  SimpleBarChart,
  SimplePieChart,
} from "@workspace/ui/components/analytics-charts";
import {
  useSubmissionsAnalytics,
  useUsersAnalytics,
  useQuestionsAnalytics,
  useGroupsAnalytics,
} from "@workspace/api-client";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { hasAnyCapability } from "@/lib/auth/capabilities";
import { fillDailyGaps } from "@/lib/chart-utils";

type Tab = "submissions" | "users" | "questions" | "groups";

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
        {loading ? <Skeleton className="h-64 w-full" /> : children}
      </CardContent>
    </Card>
  );
}

function SubmissionsTab() {
  const { t } = useDictionary();
  const { data, isLoading } = useSubmissionsAnalytics();

  const dailyData = fillDailyGaps(
    (data?.daily ?? []).map((d) => ({ date: d.date, count: d.count })),
    30,
  );

  const topUsers = data?.topUsers ?? [];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title={t("analytics.submissions.dailyTrend")} loading={isLoading}>
          <SimpleBarChart
            data={dailyData}
            xKey="date"
            valueKey="count"
          />
        </ChartCard>
        <ChartCard title={t("analytics.submissions.scoreDistribution")} loading={isLoading}>
          <SimpleBarChart
            data={data?.scoreDistribution ?? []}
            xKey="range"
            valueKey="count"
          />
        </ChartCard>
      </div>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">{t("analytics.submissions.topUsers")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="py-2 pe-4 text-start font-medium">{t("analytics.submissions.name")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("analytics.submissions.email")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("analytics.submissions.country")}</th>
                    <th className="py-2 pe-4 text-end font-medium">{t("analytics.submissions.submissions")}</th>
                    <th className="py-2 text-end font-medium">{t("analytics.submissions.avgScore")}</th>
                  </tr>
                </thead>
                <tbody>
                  {topUsers.map((u, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pe-4">{u.name}</td>
                      <td className="py-2 pe-4 text-muted-foreground">{u.email}</td>
                      <td className="py-2 pe-4 text-muted-foreground">{u.country ?? "—"}</td>
                      <td className="py-2 pe-4 text-end font-medium">{u.submissions}</td>
                      <td className="py-2 text-end">{u.avgScore}%</td>
                    </tr>
                  ))}
                  {topUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-muted-foreground">—</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function UsersTab() {
  const { t } = useDictionary();
  const { data, isLoading } = useUsersAnalytics();

  const regData = fillDailyGaps(
    (data?.dailyRegistrations ?? []).map((d) => ({ date: d.date, count: d.count })),
    30,
  );

  // Auth method distribution for the last 30 days (sum of authMethodsDaily)
  const authMethodsTotals = (data?.authMethodsDaily ?? []).reduce(
    (acc, d) => ({
      credentials: acc.credentials + (d.credentials ?? 0),
      google: acc.google + (d.google ?? 0),
    }),
    { credentials: 0, google: 0 },
  );
  const authPieData = [
    { name: t("analytics.users.credentials"), value: authMethodsTotals.credentials },
    { name: t("analytics.users.google"), value: authMethodsTotals.google },
  ].filter((d) => d.value > 0);

  const activeData = [
    { status: t("analytics.users.active"), count: data?.activeVsInactive.active ?? 0 },
    { status: t("analytics.users.inactive"), count: data?.activeVsInactive.inactive ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title={t("analytics.users.dailyRegistrations")} loading={isLoading}>
          <SimpleBarChart
            data={regData}
            xKey="date"
            valueKey="count"
          />
        </ChartCard>
        <ChartCard title={t("analytics.users.topCountries")} loading={isLoading}>
          <SimpleBarChart
            data={(data?.countries ?? []).map((c) => ({ country: c.country, count: c.count }))}
            xKey="country"
            valueKey="count"
            color="hsl(221 83% 53%)"
          />
        </ChartCard>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCard title={t("analytics.users.authMethodsDaily")} loading={isLoading}>
          {authPieData.length > 0 ? (
            <SimplePieChart data={authPieData} height={220} innerRadius={55} />
          ) : (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              {t("analytics.users.noRegistrations")}
            </div>
          )}
        </ChartCard>
        <ChartCard title={t("analytics.users.activeVsInactive")} loading={isLoading}>
          <SimpleBarChart
            data={activeData}
            xKey="status"
            valueKey="count"
            color="hsl(142 71% 45%)"
          />
        </ChartCard>
      </div>
    </div>
  );
}

function QuestionsTab() {
  const { t } = useDictionary();
  const { data, isLoading } = useQuestionsAnalytics();

  const dailyQuestionsData = fillDailyGaps(
    (data?.dailyQuestions ?? []).map((q) => ({ date: q.date, count: q.count })),
    90,
  );

  return (
    <div className="space-y-6">
      <ChartCard title={t("analytics.questions.dailyQuestionsTitle")} loading={isLoading}>
        <SimpleBarChart
          data={dailyQuestionsData}
          xKey="date"
          valueKey="count"
          color="hsl(38 92% 50%)"
        />
      </ChartCard>
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCard title={t("analytics.questions.byLevel")} loading={isLoading}>
          <SimpleBarChart
            data={(data?.byLevel ?? []).map((x) => ({ level: x.level ?? "—", count: x.count }))}
            xKey="level"
            valueKey="count"
          />
        </ChartCard>
        <ChartCard title={t("analytics.questions.byFormat")} loading={isLoading}>
          <SimpleBarChart
            data={(data?.byFormat ?? []).map((x) => ({ format: x.format ?? "—", count: x.count }))}
            xKey="format"
            valueKey="count"
            color="hsl(221 83% 53%)"
          />
        </ChartCard>
        <ChartCard title={t("analytics.questions.byQuestionType")} loading={isLoading}>
          <SimpleBarChart
            data={(data?.byQuestionType ?? []).map((x) => ({ name: x.name, count: x.count }))}
            xKey="name"
            valueKey="count"
            color="hsl(142 71% 45%)"
          />
        </ChartCard>
        <ChartCard title={t("analytics.questions.byPart")} loading={isLoading}>
          <SimpleBarChart
            data={(data?.byPart ?? []).map((x) => ({ part: String(x.part), count: x.count }))}
            xKey="part"
            valueKey="count"
            color="hsl(38 92% 50%)"
          />
        </ChartCard>
      </div>
      <ChartCard title={t("analytics.questions.bySurah")} loading={isLoading}>
        <SimpleBarChart
          data={(data?.bySurah ?? []).map((x) => ({ surah: String(x.surahNumber), count: x.count }))}
          xKey="surah"
          valueKey="count"
          height={300}
          color="hsl(270 67% 47%)"
        />
      </ChartCard>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">{t("analytics.questions.topCreators")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="py-2 pe-4 text-start font-medium">{t("analytics.submissions.name")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("analytics.submissions.email")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("analytics.submissions.country")}</th>
                    <th className="py-2 text-end font-medium">{t("analytics.questions.questionsCreated")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.topCreators ?? []).map((c, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pe-4 font-medium">{c.name}</td>
                      <td className="py-2 pe-4 text-muted-foreground">{c.email ?? "—"}</td>
                      <td className="py-2 pe-4 text-muted-foreground">{c.country ?? "—"}</td>
                      <td className="py-2 text-end font-medium">{c.questions}</td>
                    </tr>
                  ))}
                  {(data?.topCreators ?? []).length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">—</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatTile({
  label,
  value,
  loading,
}: {
  label: string;
  value: string | number;
  loading: boolean;
}) {
  return (
    <Card>
      <CardContent className="py-4">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {label}
        </p>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-16" />
        ) : (
          <p className="mt-1 text-2xl font-bold">{value}</p>
        )}
      </CardContent>
    </Card>
  );
}

function GroupsTab() {
  const { t } = useDictionary();
  const { data, isLoading } = useGroupsAnalytics();

  const dailyData = fillDailyGaps(
    (data?.dailyGroups ?? []).map((d) => ({ date: d.date, count: d.count })),
    30,
  );

  const statusPie = [
    { name: t("analytics.groups.active"), value: data?.membershipStatus.active ?? 0 },
    { name: t("analytics.groups.pending"), value: data?.membershipStatus.pending ?? 0 },
  ].filter((d) => d.value > 0);

  const applicationsData = [
    { status: t("analytics.groups.pending"), count: data?.applications.pending ?? 0 },
    { status: t("analytics.groups.approved"), count: data?.applications.approved ?? 0 },
    { status: t("analytics.groups.rejected"), count: data?.applications.rejected ?? 0 },
  ];

  const topGroups = data?.topGroups ?? [];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatTile label={t("analytics.groups.totalGroups")} value={data?.totals.totalGroups ?? 0} loading={isLoading} />
        <StatTile label={t("analytics.groups.activeMembers")} value={data?.totals.activeMemberships ?? 0} loading={isLoading} />
        <StatTile label={t("analytics.groups.pendingRequests")} value={data?.totals.pendingRequests ?? 0} loading={isLoading} />
        <StatTile label={t("analytics.groups.owners")} value={data?.totals.owners ?? 0} loading={isLoading} />
        <StatTile label={t("analytics.groups.avgMembers")} value={data?.totals.avgMembersPerGroup ?? 0} loading={isLoading} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title={t("analytics.groups.dailyGroups")} loading={isLoading}>
          <SimpleBarChart data={dailyData} xKey="date" valueKey="count" color="hsl(221 83% 53%)" />
        </ChartCard>
        <ChartCard title={t("analytics.groups.membersDistribution")} loading={isLoading}>
          <SimpleBarChart
            data={data?.membersDistribution ?? []}
            xKey="range"
            valueKey="count"
            color="hsl(142 71% 45%)"
          />
        </ChartCard>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ChartCard title={t("analytics.groups.membershipStatus")} loading={isLoading}>
          {statusPie.length > 0 ? (
            <SimplePieChart data={statusPie} height={220} innerRadius={55} />
          ) : (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              {t("analytics.groups.noData")}
            </div>
          )}
        </ChartCard>
        <ChartCard title={t("analytics.groups.applications")} loading={isLoading}>
          <SimpleBarChart
            data={applicationsData}
            xKey="status"
            valueKey="count"
            color="hsl(38 92% 50%)"
          />
        </ChartCard>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">{t("analytics.groups.topGroups")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="py-2 pe-4 text-start font-medium">{t("analytics.groups.groupName")}</th>
                    <th className="py-2 pe-4 text-start font-medium">{t("analytics.groups.owner")}</th>
                    <th className="py-2 text-end font-medium">{t("analytics.groups.members")}</th>
                  </tr>
                </thead>
                <tbody>
                  {topGroups.map((grp, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pe-4 font-medium">{grp.name}</td>
                      <td className="py-2 pe-4 text-muted-foreground">{grp.owner || "—"}</td>
                      <td className="py-2 text-end font-medium">{grp.members}</td>
                    </tr>
                  ))}
                  {topGroups.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-muted-foreground">—</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AnalyticsSection() {
  const { t } = useDictionary();
  const { user } = useAuth();
  const canRead = hasAnyCapability(user, ["analytics.read"]);
  const [tab, setTab] = React.useState<Tab>("submissions");

  if (!canRead) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-sm text-muted-foreground">
        {t("common.forbidden") || "Access denied."}
      </div>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "submissions", label: t("analytics.submissions.title") },
    { key: "users", label: t("analytics.users.title") },
    { key: "questions", label: t("analytics.questions.title") },
    { key: "groups", label: t("analytics.groups.title") },
  ];

  return (
    <div className="space-y-6">
      <div className="flex gap-1 rounded-lg border bg-muted/40 p-1 w-fit">
        {tabs.map((tabItem) => (
          <button
            key={tabItem.key}
            onClick={() => setTab(tabItem.key)}
            className={[
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              tab === tabItem.key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            {tabItem.label}
          </button>
        ))}
      </div>
      {tab === "submissions" && <SubmissionsTab />}
      {tab === "users" && <UsersTab />}
      {tab === "questions" && <QuestionsTab />}
      {tab === "groups" && <GroupsTab />}
    </div>
  );
}
