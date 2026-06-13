"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useAdminQuizAttempt } from "@workspace/api-client";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { hasAnyCapability } from "@/lib/auth/capabilities";
import { ResultBreakdown } from "@/components/quiz/result-breakdown";

type Props = { attemptId: string };

export function SubmissionDetailSection({ attemptId }: Props) {
  const { t } = useDictionary();
  const params = useParams();
  const lang = (params?.lang as string) || "en";
  const { user } = useAuth();
  const canRead = hasAnyCapability(user, ["submissions.read"]);

  const query = useAdminQuizAttempt(attemptId, { enabled: canRead });

  if (!canRead) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          {t("submissions.noAccess")}
        </CardContent>
      </Card>
    );
  }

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
          {t("submissions.loadError")}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      <Button asChild variant="ghost" size="sm" className="w-fit gap-1">
        <Link href={`/${lang}/dashboard/submissions`}>
          <ArrowLeft className="size-4" />
          {t("submissions.title")}
        </Link>
      </Button>
      {query.data.user ? (
        <Card>
          <CardContent className="grid gap-1 py-4">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("submissions.columns.user")}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              {query.data.user.country ? (
                <img
                  src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${query.data.user.country}.svg`}
                  alt={query.data.user.country}
                  className="h-3.5 w-5 rounded-sm object-cover"
                />
              ) : null}
              {query.data.user.name}
            </span>
            <span className="text-xs text-muted-foreground">{query.data.user.email}</span>
          </CardContent>
        </Card>
      ) : null}
      <ResultBreakdown attempt={query.data} />
    </div>
  );
}
