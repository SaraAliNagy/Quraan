"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { Download } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  useGroupDashboardSubmissions,
  useMyGroups,
} from "@workspace/api-client";
import type { GroupSubmissionSummary } from "@workspace/types";
import { formatDate } from "@/lib/date-utils";
import { toCsv, downloadFile } from "@/lib/csv";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canManageGroups } from "@/lib/auth/capabilities";

const PAGE_SIZE = 20;
const ALL_GROUPS = "__all__";

type Filters = {
  groupId: string;
  search: string;
  dateFrom: string;
  dateTo: string;
  minScore: string;
  maxScore: string;
};

const EMPTY_FILTERS: Filters = {
  groupId: ALL_GROUPS,
  search: "",
  dateFrom: "",
  dateTo: "",
  minScore: "",
  maxScore: "",
};

export function GroupSubmissionsSection() {
  const { t, tp, locale } = useDictionary();
  const params = useParams();
  const lang = (params?.lang as string) || locale;
  const { user } = useAuth();
  const canManage = canManageGroups(user);

  const [filters, setFilters] = React.useState<Filters>(EMPTY_FILTERS);
  const [debounced, setDebounced] = React.useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = React.useState(1);
  // Persist full rows so export works across pages.
  const [selected, setSelected] = React.useState<
    Record<string, GroupSubmissionSummary>
  >({});

  React.useEffect(() => {
    const handle = setTimeout(() => setDebounced(filters), 300);
    return () => clearTimeout(handle);
  }, [filters]);
  React.useEffect(() => setPage(1), [debounced]);

  const groupsQuery = useMyGroups({ pageSize: 100 }, { enabled: canManage });

  const query = useGroupDashboardSubmissions(
    {
      page,
      pageSize: PAGE_SIZE,
      groupId:
        debounced.groupId === ALL_GROUPS ? undefined : debounced.groupId,
      search: debounced.search.trim() || undefined,
      dateFrom: debounced.dateFrom || undefined,
      dateTo: debounced.dateTo || undefined,
      minPercentage: debounced.minScore ? Number(debounced.minScore) : undefined,
      maxPercentage: debounced.maxScore ? Number(debounced.maxScore) : undefined,
    },
    { enabled: canManage },
  );

  if (!canManage) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          {t("groups.dashboard.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const items = query.data?.items ?? [];
  const total = query.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const groups = groupsQuery.data?.items ?? [];
  const selectedIds = Object.keys(selected);

  const onChange = (key: keyof Filters, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const toggleRow = (row: GroupSubmissionSummary, checked: boolean) =>
    setSelected((prev) => {
      const next = { ...prev };
      if (checked) next[row.id] = row;
      else delete next[row.id];
      return next;
    });

  const allOnPageSelected =
    items.length > 0 && items.every((i) => selected[i.id]);
  const toggleAllOnPage = (checked: boolean) =>
    setSelected((prev) => {
      const next = { ...prev };
      for (const row of items) {
        if (checked) next[row.id] = row;
        else delete next[row.id];
      }
      return next;
    });

  const exportSelected = () => {
    const rows = Object.values(selected);
    if (rows.length === 0) return;
    const headers = [
      "Name",
      "Email",
      "Country",
      "Groups",
      "Score",
      "Total",
      "Percentage",
      "Submitted At",
    ];
    const data = rows.map((r) => [
      r.user?.name ?? "",
      r.user?.email ?? "",
      r.user?.country ?? "",
      r.groups.join("; "),
      r.score ?? 0,
      r.totalQuestions,
      (r.percentage ?? 0).toFixed(1),
      r.submittedAt ?? "",
    ]);
    downloadFile(`group-submissions-${Date.now()}.csv`, toCsv(headers, data));
  };

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{t("groups.dashboard.submissionsTitle")}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {t("groups.dashboard.submissionsSubtitle")}
          </p>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="grid gap-3 py-4 md:grid-cols-3 lg:grid-cols-6">
          <div className="grid gap-1.5">
            <Label>{t("groups.dashboard.filters.group")}</Label>
            <Select
              value={filters.groupId}
              onValueChange={(v) => onChange("groupId", v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_GROUPS}>
                  {t("groups.dashboard.filters.allGroups")}
                </SelectItem>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gs-search">
              {t("groups.dashboard.searchPlaceholder")}
            </Label>
            <Input
              id="gs-search"
              value={filters.search}
              onChange={(e) => onChange("search", e.target.value)}
              placeholder={t("groups.dashboard.searchPlaceholder")}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gs-from">{t("groups.dashboard.filters.dateFrom")}</Label>
            <Input
              id="gs-from"
              type="date"
              value={filters.dateFrom}
              onChange={(e) => onChange("dateFrom", e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gs-to">{t("groups.dashboard.filters.dateTo")}</Label>
            <Input
              id="gs-to"
              type="date"
              value={filters.dateTo}
              onChange={(e) => onChange("dateTo", e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gs-min">{t("groups.dashboard.filters.minScore")}</Label>
            <Input
              id="gs-min"
              type="number"
              min={0}
              max={100}
              value={filters.minScore}
              onChange={(e) => onChange("minScore", e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gs-max">{t("groups.dashboard.filters.maxScore")}</Label>
            <Input
              id="gs-max"
              type="number"
              min={0}
              max={100}
              value={filters.maxScore}
              onChange={(e) => onChange("maxScore", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Checkbox
            id="select-all"
            checked={allOnPageSelected}
            onCheckedChange={(v) => toggleAllOnPage(v === true)}
          />
          <Label htmlFor="select-all" className="text-sm text-muted-foreground">
            {t("groups.dashboard.selectAll")}
          </Label>
          {selectedIds.length > 0 ? (
            <span className="text-sm text-muted-foreground">
              · {tp("groups.dashboard.selected", { count: selectedIds.length })}
            </span>
          ) : null}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={exportSelected}
          disabled={selectedIds.length === 0}
        >
          <Download className="size-4" />
          {t("groups.dashboard.export")}
        </Button>
      </div>

      {query.isLoading ? (
        <div className="grid gap-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : query.isError ? (
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {t("groups.dashboard.loadError")}
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            {t("groups.dashboard.noSubmissions")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-2">
          {items.map((submission) => (
            <SubmissionRow
              key={submission.id}
              submission={submission}
              lang={lang}
              checked={!!selected[submission.id]}
              onToggle={(v) => toggleRow(submission, v)}
              scoreText={tp("submissions.scoreFormat", {
                score: submission.score ?? 0,
                total: submission.totalQuestions,
              })}
              groupLabel={t("groups.dashboard.group")}
              dateLabel={t("submissions.columns.date")}
              scoreLabel={t("submissions.columns.score")}
              percentageLabel={t("submissions.columns.percentage")}
              anonymousLabel={t("submissions.anonymous")}
            />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || query.isFetching}
          >
            {t("iam.pagination.previous")}
          </Button>
          <span className="text-sm text-muted-foreground">
            {t("iam.pagination.page")} {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || query.isFetching}
          >
            {t("iam.pagination.next")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function SubmissionRow({
  submission,
  lang,
  checked,
  onToggle,
  scoreText,
  groupLabel,
  dateLabel,
  scoreLabel,
  percentageLabel,
  anonymousLabel,
}: {
  submission: GroupSubmissionSummary;
  lang: string;
  checked: boolean;
  onToggle: (checked: boolean) => void;
  scoreText: string;
  groupLabel: string;
  dateLabel: string;
  scoreLabel: string;
  percentageLabel: string;
  anonymousLabel: string;
}) {
  const submittedDate = formatDate(
    submission.submittedAt,
    lang === "ar" ? "ar" : "en",
  );
  return (
    <Card>
      <CardContent className="grid gap-3 py-4 md:grid-cols-[auto_1.4fr_1fr_1fr_auto_auto] md:items-center md:gap-6">
        <Checkbox
          checked={checked}
          onCheckedChange={(v) => onToggle(v === true)}
          aria-label="select row"
        />
        <div className="grid gap-0.5">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium">
            {submission.user?.country ? (
              <img
                src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${submission.user.country}.svg`}
                alt={submission.user.country}
                className="h-3.5 w-5 rounded-sm object-cover"
              />
            ) : null}
            {submission.user?.name || anonymousLabel}
          </span>
          {submission.user?.email ? (
            <span className="text-xs text-muted-foreground">
              {submission.user.email}
            </span>
          ) : null}
        </div>
        <div className="grid gap-0.5">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {groupLabel}
          </span>
          <span className="text-sm">
            {submission.groups.length > 0 ? submission.groups.join(", ") : "—"}
          </span>
        </div>
        <div className="grid gap-0.5">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {dateLabel}
          </span>
          <span className="text-sm">{submittedDate}</span>
        </div>
        <div className="grid gap-0.5">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {scoreLabel}
          </span>
          <span className="text-sm font-semibold">{scoreText}</span>
        </div>
        <div className="grid gap-0.5">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {percentageLabel}
          </span>
          <span className="text-sm font-semibold text-primary">
            {(submission.percentage ?? 0).toFixed(1)}%
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
