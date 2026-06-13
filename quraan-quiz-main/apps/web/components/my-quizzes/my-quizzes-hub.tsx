"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useMyQuizAttempts } from "@workspace/api-client";
import type { QuizAttemptSummary } from "@workspace/types";
import { formatDate } from "@/lib/date-utils";
import { useDictionary } from "@/hooks/useDictionary";

const PAGE_SIZE = 10;

export function MyQuizzesHub() {
  const { t, tp, locale } = useDictionary();
  const params = useParams();
  const lang = (params?.lang as string) || locale;

  const [page, setPage] = React.useState(1);
  const query = useMyQuizAttempts(
    { page, pageSize: PAGE_SIZE, sortBy: "submittedAt", sortDirection: "desc" },
    { enabled: true },
  );

  if (query.isLoading) {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-destructive">
          {t("myQuizzes.loadError")}
        </CardContent>
      </Card>
    );
  }

  const items = query.data?.items ?? [];
  const total = query.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("myQuizzes.title")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 py-6 text-sm text-muted-foreground">
          <p>{t("myQuizzes.empty")}</p>
          <Button asChild className="w-fit">
            <Link href={`/${lang}/take-quiz`}>{t("myQuizzes.takeOne")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{t("myQuizzes.title")}</CardTitle>
          <p className="text-sm text-muted-foreground">{t("myQuizzes.subtitle")}</p>
        </CardHeader>
      </Card>

      <div className="grid gap-3">
        {items.map((attempt) => (
          <SubmissionRow
            key={attempt.id}
            attempt={attempt}
            lang={lang}
            dateLabel={t("myQuizzes.columns.date")}
            scoreLabel={t("myQuizzes.columns.score")}
            percentageLabel={t("myQuizzes.columns.percentage")}
            viewLabel={t("myQuizzes.view")}
            scoreText={tp("myQuizzes.scoreFormat", {
              score: attempt.score ?? 0,
              total: attempt.totalQuestions,
            })}
          />
        ))}
      </div>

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
  attempt,
  lang,
  dateLabel,
  scoreLabel,
  percentageLabel,
  viewLabel,
  scoreText,
}: {
  attempt: QuizAttemptSummary;
  lang: string;
  dateLabel: string;
  scoreLabel: string;
  percentageLabel: string;
  viewLabel: string;
  scoreText: string;
}) {
  const submittedDate = formatDate(attempt.submittedAt, lang === "ar" ? "ar" : "en");

  return (
    <Card>
      <CardContent className="grid gap-3 py-4 md:grid-cols-[1fr_auto_auto_auto] md:items-center md:gap-6">
        <div className="grid gap-0.5">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {dateLabel}
          </span>
          <span className="text-sm font-medium">{submittedDate}</span>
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
            {(attempt.percentage ?? 0).toFixed(1)}%
          </span>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href={`/${lang}/my-quizzes/${attempt.id}`}>{viewLabel}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
