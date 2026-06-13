"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { getAccessToken } from "@/lib/auth/token-storage";
import {
  toApiError,
  useGeneralSettings,
  useQuizAttempt,
  useSaveQuizAnswers,
  useSubmitAnonymousQuizAttempt,
  useSubmitQuizAttempt,
} from "@workspace/api-client";
import type {
  QuizAttempt,
  QuizAttemptAnswer,
  SubmitWithAuthResponse,
} from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { QuestionCard } from "./question-card";
import { QuizProgressBar } from "./progress-bar";
import { SubmitConfirmDialog } from "./submit-confirm-dialog";
import { AuthPromptModal } from "./auth-prompt-modal";

const SAVE_DEBOUNCE_MS = 500;

type Props = { attemptId: string };

/** Countdown ring shown in the header area. */
function TimerRing({
  seconds,
  total,
}: {
  seconds: number;
  total: number;
}) {
  const pct = total > 0 ? seconds / total : 1;
  const r = 20;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - pct);
  const urgent = seconds <= 5;

  return (
    <div className="flex items-center gap-2">
      <svg width={52} height={52} className="-rotate-90">
        <circle cx={26} cy={26} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={4} />
        <circle
          cx={26}
          cy={26}
          r={r}
          fill="none"
          stroke={urgent ? "hsl(var(--destructive))" : "hsl(var(--primary))"}
          strokeWidth={4}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000 linear"
        />
      </svg>
      <span
        className={[
          "text-lg font-bold tabular-nums",
          urgent ? "text-destructive" : "text-foreground",
        ].join(" ")}
      >
        {seconds}s
      </span>
    </div>
  );
}

export function QuizPlayHub({ attemptId }: Props) {
  const { t, tp, locale } = useDictionary();
  const router = useRouter();
  const params = useParams();
  const lang = (params?.lang as string) || locale;
  const { status: authStatus, applySession } = useAuth();

  const queryClient = useQueryClient();
  const attemptQuery = useQuizAttempt(attemptId, { enabled: true });
  const settingsQuery = useGeneralSettings({ enabled: true });
  const saveMutation = useSaveQuizAnswers();
  const submitMutation = useSubmitQuizAttempt();
  const submitAnonMutation = useSubmitAnonymousQuizAttempt();

  const [answers, setAnswers] = React.useState<Record<string, QuizAttemptAnswer>>({});
  const [currentIdx, setCurrentIdx] = React.useState(0);
  // Per-question timer (used when allowGoBack = false)
  const [timeLeft, setTimeLeft] = React.useState<number | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  // Total quiz timer (used when allowGoBack = true)
  const [totalTimeLeft, setTotalTimeLeft] = React.useState<number | null>(null);
  const totalTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  // Always-current ref so the interval callback never reads a stale closure value.
  const attemptDataRef = React.useRef(attemptQuery.data);
  attemptDataRef.current = attemptQuery.data;
  // Total question count — needed for the total timer before early returns.
  const questionsForTimer = (attemptDataRef.current as QuizAttempt | undefined)?.questions.length ?? 0;

  // Prevent double-submission: set to true when the quiz is submitted intentionally
  // (via Submit button or timer auto-submit) so the exit handler skips re-submitting.
  const quizSubmittedRef = React.useRef(false);

  // Always-fresh function that submits the current answers on page exit.
  // Updated every render so it closes over the latest answers/authStatus.
  const submitOnLeaveRef = React.useRef<(() => void) | null>(null);
  submitOnLeaveRef.current = () => {
    if (quizSubmittedRef.current) return;
    const attempt = attemptDataRef.current as QuizAttempt | undefined;
    if (!attempt || attempt.status !== "in_progress") return;

    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";
    const isAuth = authStatus === "authenticated";
    const endpoint = isAuth
      ? `${apiBase}/quiz-attempts/${attemptId}/submit`
      : `${apiBase}/quiz-attempts/${attemptId}/submit-anonymous`;

    const token = getAccessToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    // keepalive:true keeps the request alive even after the page unloads.
    fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ answers }),
      keepalive: true,
      credentials: "include",
    }).catch(() => {});
  };
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [authOpen, setAuthOpen] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [pendingAutoSubmit, setPendingAutoSubmit] = React.useState(false);

  const settings = settingsQuery.data;
  const questionTimeSeconds = settings?.questionTimeSeconds ?? 0;
  const allowGoBack = settings?.allowGoBack ?? true;

  // Auto-submit when the user exits the quiz (tab close, browser navigation, or
  // in-app Next.js navigation). Uses keepalive fetch so the request survives unload.
  // Registered once — submitOnLeaveRef.current is refreshed on every render.
  React.useEffect(() => {
    const handleBeforeUnload = () => submitOnLeaveRef.current?.();
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      submitOnLeaveRef.current?.(); // fires on Next.js client-side navigation
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hydrate local state from server attempt (in-progress only).
  React.useEffect(() => {
    const data = attemptQuery.data;
    if (!data) return;
    if (data.status === "submitted") {
      router.replace(`/${lang}/take-quiz/${attemptId}/result`);
      return;
    }
    setAnswers((current) =>
      Object.keys(current).length === 0 ? data.answers : current,
    );
  }, [attemptQuery.data, attemptId, lang, router]);

  // Debounced autosave whenever local answers change after hydration.
  const lastSavedRef = React.useRef<string>(JSON.stringify({}));
  React.useEffect(() => {
    if (!attemptQuery.data || attemptQuery.data.status === "submitted") return;
    const serialized = JSON.stringify(answers);
    if (serialized === lastSavedRef.current) return;
    const handle = setTimeout(() => {
      saveMutation
        .mutateAsync({ id: attemptId, payload: { answers } })
        .then(() => { lastSavedRef.current = serialized; })
        .catch(() => {});
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [answers, attemptId, attemptQuery.data, saveMutation]);

  // When the timer expires on the last question with allowGoBack disabled,
  // auto-submit the quiz without showing the confirmation dialog.
  // This effect must live before any early returns to satisfy Rules of Hooks.
  React.useEffect(() => {
    if (!pendingAutoSubmit) return;
    setPendingAutoSubmit(false);
    setSubmitError(null);
    if (authStatus === "authenticated") {
      submitMutation
        .mutateAsync({ id: attemptId, payload: { answers } })
        .then((submitted) => {
          quizSubmittedRef.current = true;
          queryClient.setQueryData(["quiz-attempts", "by-id", attemptId], submitted);
          router.push(`/${lang}/take-quiz/${attemptId}/result`);
        })
        .catch((err) => {
          const apiError = toApiError(err);
          setSubmitError(apiError.message || t("quiz.play.loadError"));
        });
      return;
    }
    submitAnonMutation
      .mutateAsync({ id: attemptId, payload: { answers } })
      .then((submitted) => {
        quizSubmittedRef.current = true;
        queryClient.setQueryData(["quiz-attempts", "by-id", attemptId], submitted);
        router.push(`/${lang}/take-quiz/${attemptId}/result?save=1`);
      })
      .catch((err) => {
        const apiError = toApiError(err);
        setSubmitError(apiError.message || t("quiz.play.loadError"));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAutoSubmit]);

  // ── Per-question timer (allowGoBack = false) ──────────────────────────
  // Resets on every question change and force-advances when it hits zero.
  React.useEffect(() => {
    if (!questionTimeSeconds || questionTimeSeconds <= 0 || allowGoBack) {
      setTimeLeft(null);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    if (timerRef.current) clearInterval(timerRef.current);
    setTimeLeft(questionTimeSeconds);

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setCurrentIdx((idx) => {
            const attempt = attemptDataRef.current as QuizAttempt | undefined;
            if (!attempt) return idx;
            if (idx < attempt.questions.length - 1) return idx + 1;
            // Last question — auto-submit without confirmation dialog
            setPendingAutoSubmit(true);
            return idx;
          });
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, questionTimeSeconds, allowGoBack]);

  // ── Total quiz timer (allowGoBack = true) ─────────────────────────────
  // Starts once when the quiz loads and counts down the total allowed time
  // (questionTimeSeconds × questions). Does NOT reset between questions.
  // When it hits zero the quiz is auto-submitted.
  React.useEffect(() => {
    if (totalTimerRef.current) clearInterval(totalTimerRef.current);

    if (!questionTimeSeconds || questionTimeSeconds <= 0 || !allowGoBack || questionsForTimer <= 0) {
      setTotalTimeLeft(null);
      return;
    }

    const totalTime = questionTimeSeconds * questionsForTimer;
    setTotalTimeLeft(totalTime);

    totalTimerRef.current = setInterval(() => {
      setTotalTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(totalTimerRef.current!);
          setPendingAutoSubmit(true);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => { if (totalTimerRef.current) clearInterval(totalTimerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionTimeSeconds, allowGoBack, questionsForTimer]);

  if (attemptQuery.isLoading || settingsQuery.isLoading) {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-3 w-full" />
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

  if (attemptQuery.data.status === "submitted") {
    return <Skeleton className="h-48 w-full" />;
  }

  const attempt: QuizAttempt = attemptQuery.data;
  const total = attempt.questions.length;
  const safeIdx = Math.min(currentIdx, total - 1);
  const question = attempt.questions[safeIdx];
  const answeredCount = Object.keys(answers).length;
  const isLastQuestion = safeIdx === total - 1;

  const handleAnswerChange = (qid: string, value: QuizAttemptAnswer | undefined) => {
    setAnswers((prev) => {
      const next = { ...prev };
      if (value === undefined) delete next[qid];
      else next[qid] = value;
      return next;
    });
  };

  const handleAttemptSubmit = () => {
    setSubmitError(null);
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setSubmitError(null);
    if (authStatus === "authenticated") {
      try {
        const submitted = await submitMutation.mutateAsync({ id: attemptId, payload: { answers } });
        quizSubmittedRef.current = true;
        queryClient.setQueryData(["quiz-attempts", "by-id", attemptId], submitted);
        setConfirmOpen(false);
        router.push(`/${lang}/take-quiz/${attemptId}/result`);
      } catch (err) {
        const apiError = toApiError(err);
        setSubmitError(apiError.message || t("quiz.play.loadError"));
      }
      return;
    }
    // Anonymous: submit without account, then redirect to result (save-later prompt shown there)
    try {
      const submitted = await submitAnonMutation.mutateAsync({ id: attemptId, payload: { answers } });
      quizSubmittedRef.current = true;
      queryClient.setQueryData(["quiz-attempts", "by-id", attemptId], submitted);
      setConfirmOpen(false);
      router.push(`/${lang}/take-quiz/${attemptId}/result?save=1`);
    } catch (err) {
      const apiError = toApiError(err);
      setSubmitError(apiError.message || t("quiz.play.loadError"));
    }
  };

  const handleAuthSuccess = (response: SubmitWithAuthResponse) => {
    applySession(response.auth);
    setAuthOpen(false);
    router.push(`/${lang}/take-quiz/${attemptId}/result`);
  };

  const handleNext = () => {
    if (isLastQuestion) {
      handleAttemptSubmit();
    } else {
      setCurrentIdx((i) => Math.min(total - 1, i + 1));
    }
  };

  const handlePrev = () => {
    if (allowGoBack) setCurrentIdx((i) => Math.max(0, i - 1));
  };

  return (
    <div className="grid gap-4">
      {/* Header: question position + timer + progress */}
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {tp("quiz.play.questionPosition", { current: safeIdx + 1, total })}
          </span>
          {/* Per-question timer (allowGoBack disabled) */}
          {!allowGoBack && timeLeft !== null && (
            <TimerRing seconds={timeLeft} total={questionTimeSeconds} />
          )}
          {/* Total quiz timer (allowGoBack enabled) */}
          {allowGoBack && totalTimeLeft !== null && (
            <TimerRing seconds={totalTimeLeft} total={questionTimeSeconds * total} />
          )}
        </div>
        <QuizProgressBar current={answeredCount} total={total} />
      </div>

      {/* Single question */}
      {question && (
        <QuestionCard
          key={question.questionId}
          index={safeIdx}
          total={total}
          question={question}
          answer={answers[question.questionId]}
          onChange={(answer) => handleAnswerChange(question.questionId, answer)}
        />
      )}

      {/* Navigation */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {allowGoBack ? (
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={safeIdx === 0}
          >
            {t("quiz.play.previous")}
          </Button>
        ) : (
          <div /> /* spacer to keep Next right-aligned */
        )}

        {isLastQuestion ? (
          <Button
            onClick={handleAttemptSubmit}
            disabled={submitMutation.isPending}
          >
            {t("quiz.play.submit")}
          </Button>
        ) : (
          <Button onClick={handleNext}>
            {t("quiz.play.next")}
          </Button>
        )}
      </div>

      {submitError && (
        <p className="text-sm text-destructive text-center">{submitError}</p>
      )}

      <SubmitConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        unansweredCount={Math.max(0, total - answeredCount)}
        onConfirm={() => void handleConfirmSubmit()}
        isSubmitting={submitMutation.isPending || submitAnonMutation.isPending}
      />

      <AuthPromptModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        attemptId={attemptId}
        answers={answers}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
