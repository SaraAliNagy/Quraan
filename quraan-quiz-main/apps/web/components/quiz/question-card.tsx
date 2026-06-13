"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@workspace/ui/components/card";
import { Button } from "@workspace/ui/components/button";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { cn } from "@workspace/ui/lib/utils";
import type {
  QuizAttemptAnswer,
  QuizAttemptQuestion,
} from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";

type Props = {
  index: number;
  total: number;
  question: QuizAttemptQuestion;
  answer?: QuizAttemptAnswer;
  onChange: (answer: QuizAttemptAnswer | undefined) => void;
  /** Disabled state for read-only review mode (not used in v1, kept for reuse). */
  disabled?: boolean;
};

export function QuestionCard({ index, total, question, answer, onChange, disabled }: Props) {
  const { t, locale } = useDictionary();
  const isAr = locale === "ar";
  const text = isAr ? question.text.ar : question.text.en;

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {t("quiz.play.questionPosition")
            .replace("{current}", String(index + 1))
            .replace("{total}", String(total))}
        </div>
        <h3 className="text-base font-semibold leading-snug md:text-lg" dir={isAr ? "rtl" : "ltr"}>
          {text}
        </h3>
      </CardHeader>
      <CardContent className="grid gap-3">
        {question.format === "yes_no" && (
          <YesNoChoice
            value={answer?.format === "yes_no" ? answer.boolean : undefined}
            onChange={(b) => onChange({ format: "yes_no", boolean: b })}
            disabled={disabled}
            yesLabel={t("quiz.play.yes")}
            noLabel={t("quiz.play.no")}
          />
        )}
        {question.format === "single_choice" && (
          <SingleChoice
            options={question.options ?? []}
            isAr={isAr}
            selected={
              answer?.format === "single_choice"
                ? answer.selectedShuffledIndex
                : undefined
            }
            onChange={(idx) =>
              onChange({ format: "single_choice", selectedShuffledIndex: idx })
            }
            disabled={disabled}
          />
        )}
        {question.format === "multi_choice" && (
          <MultiChoice
            options={question.options ?? []}
            isAr={isAr}
            selected={
              answer?.format === "multi_choice"
                ? answer.selectedShuffledIndices
                : []
            }
            onChange={(indices) =>
              onChange(
                indices.length > 0
                  ? {
                      format: "multi_choice",
                      selectedShuffledIndices: [...indices].sort((a, b) => a - b),
                    }
                  : undefined,
              )
            }
            disabled={disabled}
          />
        )}
      </CardContent>
    </Card>
  );
}

function YesNoChoice({
  value,
  onChange,
  disabled,
  yesLabel,
  noLabel,
}: {
  value: boolean | undefined;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  yesLabel: string;
  noLabel: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        type="button"
        size="lg"
        variant={value === true ? "default" : "outline"}
        disabled={disabled}
        onClick={() => onChange(true)}
      >
        {yesLabel}
      </Button>
      <Button
        type="button"
        size="lg"
        variant={value === false ? "default" : "outline"}
        disabled={disabled}
        onClick={() => onChange(false)}
      >
        {noLabel}
      </Button>
    </div>
  );
}

function SingleChoice({
  options,
  selected,
  onChange,
  disabled,
  isAr,
}: {
  options: { ar: string; en: string }[];
  selected: number | undefined;
  onChange: (idx: number) => void;
  disabled?: boolean;
  isAr: boolean;
}) {
  return (
    <div className="grid gap-2">
      {options.map((option, idx) => {
        const isSelected = selected === idx;
        return (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => onChange(idx)}
            className={cn(
              "flex w-full items-center justify-between rounded-lg border px-4 py-3 text-start transition-colors",
              isSelected
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/40 hover:bg-muted/40",
              disabled && "opacity-60",
            )}
            dir={isAr ? "rtl" : "ltr"}
          >
            <span className="text-sm font-medium">
              {isAr ? option.ar : option.en}
            </span>
            <span
              className={cn(
                "ms-3 inline-flex size-4 items-center justify-center rounded-full border",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-muted-foreground/40",
              )}
            >
              {isSelected ? <span className="size-1.5 rounded-full bg-current" /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function MultiChoice({
  options,
  selected,
  onChange,
  disabled,
  isAr,
}: {
  options: { ar: string; en: string }[];
  selected: number[];
  onChange: (indices: number[]) => void;
  disabled?: boolean;
  isAr: boolean;
}) {
  const set = React.useMemo(() => new Set(selected), [selected]);
  const toggle = (idx: number) => {
    const next = new Set(set);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    onChange([...next]);
  };

  return (
    <div className="grid gap-2">
      {options.map((option, idx) => {
        const isChecked = set.has(idx);
        return (
          <label
            key={idx}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-start transition-colors cursor-pointer",
              isChecked
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/40 hover:bg-muted/40",
              disabled && "opacity-60 cursor-not-allowed",
            )}
            dir={isAr ? "rtl" : "ltr"}
          >
            <Checkbox
              checked={isChecked}
              onCheckedChange={() => toggle(idx)}
              disabled={disabled}
            />
            <span className="text-sm font-medium flex-1">
              {isAr ? option.ar : option.en}
            </span>
          </label>
        );
      })}
    </div>
  );
}
