"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Badge } from "@workspace/ui/components/badge";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import type { SubmittedQuizAttempt } from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";

type Props = {
  attempt: SubmittedQuizAttempt;
};

export function ResultBreakdown({ attempt }: Props) {
  const { t, tp, locale } = useDictionary();
  const isAr = locale === "ar";

  const perQuestionMap = new Map(
    attempt.result.perQuestion.map((p) => [p.questionId, p]),
  );

  return (
    <div className="grid gap-6">
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="grid gap-4 py-6 md:grid-cols-2">
          <div className="grid gap-1">
            <span className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
              {t("quiz.result.scoreLabel")}
            </span>
            <span className="text-4xl font-bold leading-none">
              {tp("myQuizzes.scoreFormat", {
                score: attempt.result.score,
                total: attempt.result.totalQuestions,
              })}
            </span>
          </div>
          <div className="grid gap-1 md:text-end">
            <span className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
              {t("quiz.result.percentageLabel")}
            </span>
            <span className="text-4xl font-bold leading-none text-primary">
              {attempt.result.percentage.toFixed(1)}%
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {attempt.questions.map((question, index) => {
          const meta = perQuestionMap.get(question.questionId);
          const userAnswer = attempt.answers[question.questionId];

          return (
            <Card key={question.questionId}>
              <CardHeader className="gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">
                      #{index + 1}
                    </span>
                    <CardTitle
                      className="text-base leading-snug md:text-lg"
                      dir={isAr ? "rtl" : "ltr"}
                    >
                      {isAr ? question.text.ar : question.text.en}
                    </CardTitle>
                  </div>
                  <ResultTag
                    correct={meta?.isCorrect ?? false}
                    unanswered={meta?.isUnanswered ?? true}
                    correctLabel={t("quiz.result.correctTag")}
                    incorrectLabel={t("quiz.result.incorrectTag")}
                    unansweredLabel={t("quiz.result.unansweredTag")}
                  />
                </div>
              </CardHeader>
              <CardContent>
                {question.format === "yes_no" ? (
                  <YesNoBreakdown
                    question={question}
                    userAnswer={userAnswer}
                    yourAnswerLabel={t("quiz.result.yourAnswer")}
                    correctAnswerLabel={t("quiz.result.correctAnswer")}
                    noAnswerLabel={t("quiz.result.noAnswer")}
                    yesLabel={t("quiz.play.yes")}
                    noLabel={t("quiz.play.no")}
                  />
                ) : (
                  <ChoiceBreakdown
                    question={question}
                    userAnswer={userAnswer}
                    isAr={isAr}
                    yourPickLabel={t("quiz.result.yourPickMark")}
                    correctOptionLabel={t("quiz.result.correctOptionMark")}
                  />
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function ResultTag({
  correct,
  unanswered,
  correctLabel,
  incorrectLabel,
  unansweredLabel,
}: {
  correct: boolean;
  unanswered: boolean;
  correctLabel: string;
  incorrectLabel: string;
  unansweredLabel: string;
}) {
  if (unanswered) {
    return (
      <Badge variant="secondary" className="shrink-0">
        <Circle className="size-3" />
        {unansweredLabel}
      </Badge>
    );
  }
  return (
    <Badge
      variant={correct ? "default" : "destructive"}
      className={cn("shrink-0", correct && "bg-emerald-600 hover:bg-emerald-600")}
    >
      {correct ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />}
      {correct ? correctLabel : incorrectLabel}
    </Badge>
  );
}

function YesNoBreakdown({
  question,
  userAnswer,
  yourAnswerLabel,
  correctAnswerLabel,
  noAnswerLabel,
  yesLabel,
  noLabel,
}: {
  question: SubmittedQuizAttempt["questions"][number];
  userAnswer: SubmittedQuizAttempt["answers"][string] | undefined;
  yourAnswerLabel: string;
  correctAnswerLabel: string;
  noAnswerLabel: string;
  yesLabel: string;
  noLabel: string;
}) {
  const fmtBool = (value: boolean) => (value ? yesLabel : noLabel);
  const userVal = userAnswer?.format === "yes_no" ? userAnswer.boolean : undefined;
  const correctVal = question.correctBoolean;

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="rounded-md border bg-muted/30 px-3 py-2">
        <div className="text-xs uppercase tracking-widest text-muted-foreground">
          {yourAnswerLabel}
        </div>
        <div className="mt-1 text-sm font-semibold">
          {userVal === undefined ? noAnswerLabel : fmtBool(userVal)}
        </div>
      </div>
      <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-3 py-2">
        <div className="text-xs uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
          {correctAnswerLabel}
        </div>
        <div className="mt-1 text-sm font-semibold">
          {correctVal !== undefined ? fmtBool(correctVal) : "-"}
        </div>
      </div>
    </div>
  );
}

function ChoiceBreakdown({
  question,
  userAnswer,
  isAr,
  yourPickLabel,
  correctOptionLabel,
}: {
  question: SubmittedQuizAttempt["questions"][number];
  userAnswer: SubmittedQuizAttempt["answers"][string] | undefined;
  isAr: boolean;
  yourPickLabel: string;
  correctOptionLabel: string;
}) {
  const userIndices: number[] = (() => {
    if (!userAnswer) return [];
    if (userAnswer.format === "single_choice") {
      return [userAnswer.selectedShuffledIndex];
    }
    if (userAnswer.format === "multi_choice") {
      return userAnswer.selectedShuffledIndices;
    }
    return [];
  })();
  const userSet = new Set(userIndices);

  const correctIndices: number[] = (() => {
    if (question.format === "single_choice" && typeof question.correctAnswerIndex === "number") {
      return [question.correctAnswerIndex];
    }
    if (question.format === "multi_choice" && Array.isArray(question.correctAnswerIndices)) {
      return question.correctAnswerIndices;
    }
    return [];
  })();
  const correctSet = new Set(correctIndices);

  return (
    <div className="grid gap-2">
      {(question.options ?? []).map((option, idx) => {
        const isUser = userSet.has(idx);
        const isCorrect = correctSet.has(idx);
        return (
          <div
            key={idx}
            dir={isAr ? "rtl" : "ltr"}
            className={cn(
              "flex items-start gap-3 rounded-lg border px-4 py-3 transition-colors",
              isCorrect
                ? "border-emerald-500/40 bg-emerald-500/5"
                : isUser
                ? "border-destructive/40 bg-destructive/5"
                : "border-border",
            )}
          >
            <div className="flex flex-1 flex-col gap-1.5">
              <span className="text-sm font-medium">{isAr ? option.ar : option.en}</span>
              <div className="flex flex-wrap items-center gap-2">
                {isUser ? (
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {yourPickLabel}
                  </Badge>
                ) : null}
                {isCorrect ? (
                  <Badge
                    variant="default"
                    className="bg-emerald-600 text-[10px] uppercase hover:bg-emerald-600"
                  >
                    {correctOptionLabel}
                  </Badge>
                ) : null}
              </div>
            </div>
            {isCorrect ? (
              <CheckCircle2 className="size-5 text-emerald-600 shrink-0" />
            ) : isUser ? (
              <XCircle className="size-5 text-destructive shrink-0" />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
