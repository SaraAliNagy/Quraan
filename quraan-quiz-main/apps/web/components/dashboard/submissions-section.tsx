"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Download } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { formatDate } from "@/lib/date-utils";
import { toCsv, downloadFile } from "@/lib/csv";
import { useAdminQuizAttempts } from "@workspace/api-client";
import type { QuizAttemptSummary } from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { hasAnyCapability } from "@/lib/auth/capabilities";

const PAGE_SIZE = 20;

type Filters = {
  userSearch: string;
  dateFrom: string;
  dateTo: string;
  minPercentage: string;
  maxPercentage: string;
};

const EMPTY_FILTERS: Filters = {
  userSearch: "",
  dateFrom: "",
  dateTo: "",
  minPercentage: "",
  maxPercentage: "",
};

export function SubmissionsSection() {
  const { t, tp, locale } = useDictionary();
  const params = useParams();
  const lang = (params?.lang as string) || locale;
  const { user } = useAuth();

  const canRead = hasAnyCapability(user, ["submissions.read"]);

  const [filters, setFilters] = React.useState<Filters>(EMPTY_FILTERS);
  const [debounced, setDebounced] = React.useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = React.useState(1);
  // Persist full rows so export works across pages.
  const [selected, setSelected] = React.useState<
    Record<string, QuizAttemptSummary>
  >({});

  React.useEffect(() => {
    const handle = setTimeout(() => setDebounced(filters), 300);
    return () => clearTimeout(handle);
  }, [filters]);

  React.useEffect(() => {
    setPage(1);
  }, [debounced]);

  const query = useAdminQuizAttempts(
    {
      page,
      pageSize: PAGE_SIZE,
      sortBy: "submittedAt",
      sortDirection: "desc",
      userSearch: debounced.userSearch.trim() || undefined,
      dateFrom: debounced.dateFrom || undefined,
      dateTo: debounced.dateTo || undefined,
      minPercentage: debounced.minPercentage
        ? Number(debounced.minPercentage)
        : undefined,
      maxPercentage: debounced.maxPercentage
        ? Number(debounced.maxPercentage)
        : undefined,
    },
    { enabled: canRead },
  );

  if (!canRead) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          {t("submissions.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const items = query.data?.items ?? [];
  const total = query.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const selectedIds = Object.keys(selected);

  const onChange = (key: keyof Filters, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const toggleRow = (row: QuizAttemptSummary, checked: boolean) =>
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
      "Score",
      "Total",
      "Percentage",
      "Submitted At",
    ];
    const data = rows.map((r) => [
      r.user?.name ?? "",
      r.user?.email ?? "",
      r.user?.country ?? "",
      r.score ?? 0,
      r.totalQuestions,
      (r.percentage ?? 0).toFixed(1),
      r.submittedAt ?? "",
    ]);
    downloadFile(`submissions-${Date.now()}.csv`, toCsv(headers, data));
  };

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{t("submissions.title")}</CardTitle>
          <p className="text-sm text-muted-foreground">{t("submissions.subtitle")}</p>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="grid gap-3 py-4 md:grid-cols-5">
          <div className="grid gap-1.5">
            <Label htmlFor="filter-user">{t("submissions.filters.userSearchLabel")}</Label>
            <Input
              id="filter-user"
              value={filters.userSearch}
              onChange={(e) => onChange("userSearch", e.target.value)}
              placeholder={t("submissions.filters.userSearchPlaceholder")}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="filter-from">{t("submissions.filters.dateFromLabel")}</Label>
            <Input
              id="filter-from"
              type="date"
              value={filters.dateFrom}
              onChange={(e) => onChange("dateFrom", e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="filter-to">{t("submissions.filters.dateToLabel")}</Label>
            <Input
              id="filter-to"
              type="date"
              value={filters.dateTo}
              onChange={(e) => onChange("dateTo", e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="filter-min">{t("submissions.filters.minPercentageLabel")}</Label>
            <Input
              id="filter-min"
              type="number"
              min={0}
              max={100}
              value={filters.minPercentage}
              onChange={(e) => onChange("minPercentage", e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="filter-max">{t("submissions.filters.maxPercentageLabel")}</Label>
            <Input
              id="filter-max"
              type="number"
              min={0}
              max={100}
              value={filters.maxPercentage}
              onChange={(e) => onChange("maxPercentage", e.target.value)}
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
            {t("submissions.selectAll")}
          </Label>
          {selectedIds.length > 0 ? (
            <span className="text-sm text-muted-foreground">
              · {tp("submissions.selected", { count: selectedIds.length })}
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
          {t("submissions.export")}
        </Button>
      </div>

      {query.isLoading ? (
        <div className="grid gap-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : query.isError ? (
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {t("submissions.loadError")}
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            {t("submissions.empty")}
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
              userLabel={t("submissions.columns.user")}
              dateLabel={t("submissions.columns.date")}
              scoreLabel={t("submissions.columns.score")}
              percentageLabel={t("submissions.columns.percentage")}
              viewLabel={t("submissions.view")}
              anonymousLabel={t("submissions.anonymous")}
              scoreText={tp("submissions.scoreFormat", {
                score: submission.score ?? 0,
                total: submission.totalQuestions,
              })}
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
  userLabel,
  dateLabel,
  scoreLabel,
  percentageLabel,
  viewLabel,
  anonymousLabel,
  scoreText,
}: {
  submission: QuizAttemptSummary;
  lang: string;
  checked: boolean;
  onToggle: (checked: boolean) => void;
  userLabel: string;
  dateLabel: string;
  scoreLabel: string;
  percentageLabel: string;
  viewLabel: string;
  anonymousLabel: string;
  scoreText: string;
}) {
  const submittedDate = formatDate(submission.submittedAt, lang === "ar" ? "ar" : "en");

  return (
    <Card>
      <CardContent className="grid gap-3 py-4 md:grid-cols-[auto_1.4fr_1fr_auto_auto_auto] md:items-center md:gap-6">
        <Checkbox
          checked={checked}
          onCheckedChange={(v) => onToggle(v === true)}
          aria-label="select row"
        />
        <div className="grid gap-0.5">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {userLabel}
          </span>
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
        <Button asChild size="sm" variant="outline">
          <Link href={`/${lang}/dashboard/submissions/${submission.id}`}>{viewLabel}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
