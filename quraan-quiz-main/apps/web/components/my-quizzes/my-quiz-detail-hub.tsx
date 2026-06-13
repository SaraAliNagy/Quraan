"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useMyQuizAttempt } from "@workspace/api-client";
import { useDictionary } from "@/hooks/useDictionary";
import { ResultBreakdown } from "@/components/quiz/result-breakdown";

type Props = { attemptId: string };

export function MyQuizDetailHub({ attemptId }: Props) {
  const { t } = useDictionary();
  const params = useParams();
  const lang = (params?.lang as string) || "en";

  const query = useMyQuizAttempt(attemptId, { enabled: true });

  if (query.isLoading) {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-destructive">
          {t("myQuizzes.loadError")}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      <Button asChild variant="ghost" size="sm" className="w-fit gap-1">
        <Link href={`/${lang}/my-quizzes`}>
          <ArrowLeft className="size-4" />
          {t("myQuizzes.title")}
        </Link>
      </Button>
      <ResultBreakdown attempt={query.data} />
    </div>
  );
}
