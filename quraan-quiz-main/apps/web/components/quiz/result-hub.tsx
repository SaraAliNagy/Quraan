"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { useQuizAttempt, useMyQuizAttempt } from "@workspace/api-client";
import type { SubmitWithAuthResponse, SubmittedQuizAttempt } from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { ResultBreakdown } from "./result-breakdown";
import { AuthPromptModal } from "./auth-prompt-modal";

type Props = { attemptId: string };

export function QuizResultHub({ attemptId }: Props) {
  const { t } = useDictionary();
  const params = useParams();
  const searchParams = useSearchParams();
  const lang = (params?.lang as string) || "en";
  const { status: authStatus, applySession } = useAuth();

  // ?save=1 means the user just submitted anonymously and should be prompted to save
  const showSavePrompt = searchParams.get("save") === "1";
  const [saveDialogOpen, setSaveDialogOpen] = React.useState(showSavePrompt && authStatus === "unauthenticated");
  const [authModalOpen, setAuthModalOpen] = React.useState(false);

  // For authenticated users, use the auth-required endpoint; for anonymous, use the public endpoint
  const authAttemptQuery = useMyQuizAttempt(attemptId, { enabled: authStatus === "authenticated" });
  const anonAttemptQuery = useQuizAttempt(attemptId, { enabled: authStatus !== "authenticated" });

  const attemptQuery = authStatus === "authenticated" ? authAttemptQuery : anonAttemptQuery;

  React.useEffect(() => {
    if (showSavePrompt && authStatus === "unauthenticated") {
      setSaveDialogOpen(true);
    }
  }, [showSavePrompt, authStatus]);

  const handleAuthSuccess = (response: SubmitWithAuthResponse) => {
    applySession(response.auth);
    setAuthModalOpen(false);
    setSaveDialogOpen(false);
  };

  if (attemptQuery.isLoading || authStatus === "loading") {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (attemptQuery.isError || !attemptQuery.data) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-destructive">
          {t("quiz.play.loadError")}
        </CardContent>
      </Card>
    );
  }

  // Guard against stale in-progress cache data arriving before the refetch
  // completes. ResultBreakdown requires a fully submitted attempt with a
  // result field — accessing attempt.result on an in-progress attempt crashes.
  if (attemptQuery.data.status !== "submitted") {
    return <Skeleton className="h-48 w-full" />;
  }

  const submittedAttempt = attemptQuery.data as SubmittedQuizAttempt;

  return (
    <div className="grid gap-6">
      <ResultBreakdown attempt={submittedAttempt} />

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
        {authStatus === "authenticated" ? (
          <Button variant="outline" asChild>
            <Link href={`/${lang}/my-quizzes`}>{t("quiz.result.viewMyQuizzes")}</Link>
          </Button>
        ) : (
          <Button variant="outline" onClick={() => setSaveDialogOpen(true)}>
            {t("quiz.result.saveResult")}
          </Button>
        )}
        <Button asChild>
          <Link href={`/${lang}/take-quiz`}>{t("quiz.result.takeAnother")}</Link>
        </Button>
      </div>

      {/* Save result prompt for anonymous users */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("quiz.result.saveDialog.title")}</DialogTitle>
            <DialogDescription>{t("quiz.result.saveDialog.description")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 pt-2">
            <Button onClick={() => { setSaveDialogOpen(false); setAuthModalOpen(true); }}>
              {t("quiz.result.saveDialog.loginOrRegister")}
            </Button>
            <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
              {t("quiz.result.saveDialog.skip")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Auth modal — no answers to re-submit, just linking the anonymous attempt */}
      <AuthPromptModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        attemptId={attemptId}
        answers={{}}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
