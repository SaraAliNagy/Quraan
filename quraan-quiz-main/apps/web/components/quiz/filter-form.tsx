"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { cn } from "@workspace/ui/lib/utils";
import {
  toApiError,
  useGeneralSettings,
  usePreviewQuestionCount,
  useQuestionTypes,
  useStartQuizAttempt,
} from "@workspace/api-client";
import type {
  AllowedQuizFilterKey,
  PreviewQuestionCountRequest,
  QuestionLevel,
} from "@workspace/types";
import {
  PARTS as QURAN_PARTS,
  HIZBS as QURAN_HIZBS,
  QUARTERS as QURAN_QUARTERS,
  SURAHS as QURAN_SURAHS,
  normalizeArabic,
} from "@workspace/quran";
import { useDictionary } from "@/hooks/useDictionary";

const FILTER_KEYS: AllowedQuizFilterKey[] = [
  "questionType",
  "level",
  "part",
  "hizb",
  "quarter",
  "surah",
];

const LEVELS: QuestionLevel[] = ["easy", "medium", "hard"];

type FormState = {
  questionTypeIds: string[];
  levels: QuestionLevel[];
  parts: number[];
  hizbs: number[];
  quarters: number[];
  surahNumbers: number[];
};

const EMPTY_STATE: FormState = {
  questionTypeIds: [],
  levels: [],
  parts: [],
  hizbs: [],
  quarters: [],
  surahNumbers: [],
};

const toFilters = (state: FormState): PreviewQuestionCountRequest => {
  const filters: PreviewQuestionCountRequest = {};
  if (state.questionTypeIds.length) filters.questionTypeIds = state.questionTypeIds;
  if (state.levels.length) filters.levels = state.levels;
  if (state.parts.length) filters.parts = state.parts;
  if (state.hizbs.length) filters.hizbs = state.hizbs;
  if (state.quarters.length) filters.quarters = state.quarters;
  if (state.surahNumbers.length) filters.surahNumbers = state.surahNumbers;
  return filters;
};

export function QuizFilterForm() {
  const { t, tp, locale } = useDictionary();
  const router = useRouter();
  const params = useParams();
  const lang = (params?.lang as string) || "en";
  const isAr = locale === "ar";

  const settingsQuery = useGeneralSettings({ enabled: true });
  const questionTypesQuery = useQuestionTypes(
    { page: 1, pageSize: 100 },
    { enabled: settingsQuery.data?.allowedFilters.questionType ?? false },
  );
  const [state, setState] = React.useState<FormState>(EMPTY_STATE);
  const [debouncedFilters, setDebouncedFilters] = React.useState(EMPTY_STATE);

  React.useEffect(() => {
    const handle = setTimeout(() => setDebouncedFilters(state), 300);
    return () => clearTimeout(handle);
  }, [state]);

  const previewQuery = usePreviewQuestionCount(
    toFilters(debouncedFilters),
    { enabled: Boolean(settingsQuery.data) },
  );

  const startMutation = useStartQuizAttempt();
  const [startError, setStartError] = React.useState<string | null>(null);

  const allowedFilters = settingsQuery.data?.allowedFilters;
  const quizQuestionsCount = settingsQuery.data?.quizQuestionsCount ?? 10;
  const previewCount = previewQuery.data?.count;

  const toggleId = (key: keyof FormState, value: string | number) => {
    setStartError(null);
    setState((prev) => {
      const list = prev[key] as Array<typeof value>;
      const exists = list.includes(value);
      return {
        ...prev,
        [key]: exists ? list.filter((item) => item !== value) : [...list, value],
      } as FormState;
    });
  };

  const clearKey = (key: keyof FormState) => {
    setStartError(null);
    setState((prev) => ({ ...prev, [key]: [] } as FormState));
  };

  const selectAll = (key: keyof FormState, values: Array<string | number>) => {
    setStartError(null);
    setState((prev) => ({ ...prev, [key]: [...values] } as FormState));
  };

  const handleStart = async () => {
    setStartError(null);
    try {
      const result = await startMutation.mutateAsync({ filters: toFilters(state) });
      router.push(`/${lang}/take-quiz/${result.attempt.id}`);
    } catch (err) {
      const apiError = toApiError(err);
      setStartError(apiError.message || t("quiz.filtersPage.startError"));
    }
  };

  // Allow start when count > 0 (even if fewer than quizQuestionsCount — backend will use all available)
  const startDisabled =
    startMutation.isPending ||
    previewQuery.isLoading ||
    (typeof previewCount === "number" && previewCount === 0);

  if (settingsQuery.isLoading) {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (settingsQuery.isError || !settingsQuery.data || !allowedFilters) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-destructive">
          {t("quiz.filtersPage.loadError")}
        </CardContent>
      </Card>
    );
  }

  const enabledKeys = FILTER_KEYS.filter((key) => allowedFilters[key]);

  return (
    <div className="grid gap-4">
      <Card className="bg-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="text-2xl">{t("quiz.filtersPage.title")}</CardTitle>
          <p className="text-sm text-muted-foreground">{t("quiz.filtersPage.subtitle")}</p>
        </CardHeader>
      </Card>


      {enabledKeys.includes("questionType") ? (
        <FilterGroup
          title={t("quiz.filtersPage.groups.questionType")}
          selected={state.questionTypeIds.length}
          total={questionTypesQuery.data?.items.length ?? 0}
          selectedLabel={tp("quiz.filtersPage.selected", { count: state.questionTypeIds.length })}
          onClear={() => clearKey("questionTypeIds")}
          onSelectAll={() => selectAll("questionTypeIds", (questionTypesQuery.data?.items ?? []).map((qt) => qt.id))}
          clearLabel={t("quiz.filtersPage.clear")}
          selectAllLabel={t("quiz.filtersPage.selectAll")}
        >
          <div className="flex flex-wrap gap-2">
            {questionTypesQuery.isLoading
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-8 w-24" />
                ))
              : (questionTypesQuery.data?.items ?? []).map((qt) => (
                  <Chip
                    key={qt.id}
                    label={isAr ? qt.name.ar : qt.name.en}
                    selected={state.questionTypeIds.includes(qt.id)}
                    onClick={() => toggleId("questionTypeIds", qt.id)}
                  />
                ))}
          </div>
        </FilterGroup>
      ) : null}

      {enabledKeys.includes("level") ? (
        <FilterGroup
          title={t("quiz.filtersPage.groups.level")}
          selected={state.levels.length}
          total={LEVELS.length}
          selectedLabel={tp("quiz.filtersPage.selected", { count: state.levels.length })}
          onClear={() => clearKey("levels")}
          onSelectAll={() => selectAll("levels", LEVELS)}
          clearLabel={t("quiz.filtersPage.clear")}
          selectAllLabel={t("quiz.filtersPage.selectAll")}
        >
          <div className="flex flex-wrap gap-2">
            {LEVELS.map((level) => (
              <Chip
                key={level}
                label={t(`quiz.filtersPage.levels.${level}`)}
                selected={state.levels.includes(level)}
                onClick={() => toggleId("levels", level)}
              />
            ))}
          </div>
        </FilterGroup>
      ) : null}

      {enabledKeys.includes("part") ? (
        <FilterGroup
          title={t("quiz.filtersPage.groups.part")}
          selected={state.parts.length}
          total={QURAN_PARTS.length}
          selectedLabel={tp("quiz.filtersPage.selected", { count: state.parts.length })}
          onClear={() => clearKey("parts")}
          onSelectAll={() => selectAll("parts", QURAN_PARTS)}
          clearLabel={t("quiz.filtersPage.clear")}
          selectAllLabel={t("quiz.filtersPage.selectAll")}
        >
          <div className="flex flex-wrap gap-2">
            {QURAN_PARTS.map((p) => (
              <Chip
                key={p}
                label={String(p)}
                selected={state.parts.includes(p)}
                onClick={() => toggleId("parts", p)}
                compact
              />
            ))}
          </div>
        </FilterGroup>
      ) : null}

      {enabledKeys.includes("hizb") ? (
        <FilterGroup
          title={t("quiz.filtersPage.groups.hizb")}
          selected={state.hizbs.length}
          total={QURAN_HIZBS.length}
          selectedLabel={tp("quiz.filtersPage.selected", { count: state.hizbs.length })}
          onClear={() => clearKey("hizbs")}
          onSelectAll={() => selectAll("hizbs", QURAN_HIZBS)}
          clearLabel={t("quiz.filtersPage.clear")}
          selectAllLabel={t("quiz.filtersPage.selectAll")}
        >
          <div className="flex flex-wrap gap-2">
            {QURAN_HIZBS.map((h) => (
              <Chip
                key={h}
                label={String(h)}
                selected={state.hizbs.includes(h)}
                onClick={() => toggleId("hizbs", h)}
                compact
              />
            ))}
          </div>
        </FilterGroup>
      ) : null}

      {enabledKeys.includes("quarter") ? (
        <FilterGroup
          title={t("quiz.filtersPage.groups.quarter")}
          selected={state.quarters.length}
          total={QURAN_QUARTERS.length}
          selectedLabel={tp("quiz.filtersPage.selected", { count: state.quarters.length })}
          onClear={() => clearKey("quarters")}
          onSelectAll={() => selectAll("quarters", QURAN_QUARTERS.map((q) => q.number))}
          clearLabel={t("quiz.filtersPage.clear")}
          selectAllLabel={t("quiz.filtersPage.selectAll")}
        >
          <div className="flex flex-wrap gap-2">
            {QURAN_QUARTERS.map((q) => (
              <Chip
                key={q.number}
                label={String(q.number)}
                selected={state.quarters.includes(q.number)}
                onClick={() => toggleId("quarters", q.number)}
                compact
              />
            ))}
          </div>
        </FilterGroup>
      ) : null}

      {enabledKeys.includes("surah") ? (
        <SurahFilterGroup
          title={t("quiz.filtersPage.groups.surah")}
          selectedLabel={tp("quiz.filtersPage.selected", { count: state.surahNumbers.length })}
          onClear={() => clearKey("surahNumbers")}
          onSelectAll={() => selectAll("surahNumbers", QURAN_SURAHS.map((s) => s.number))}
          clearLabel={t("quiz.filtersPage.clear")}
          selectAllLabel={t("quiz.filtersPage.selectAll")}
          selected={state.surahNumbers}
          isAr={isAr}
          onToggle={(num) => toggleId("surahNumbers", num)}
        />
      ) : null}

      <Card>
        <CardContent className="flex flex-col items-stretch gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("quiz.filtersPage.previewLabel")}
            </div>
            <div className="mt-1 text-2xl font-semibold">
              {previewQuery.isLoading
                ? t("quiz.filtersPage.previewLoading")
                : typeof previewCount === "number"
                ? previewCount
                : "-"}
            </div>
            {typeof previewCount === "number" &&
              previewCount > 0 &&
              previewCount < quizQuestionsCount ? (
              <div className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                {tp("quiz.filtersPage.previewWarning", { count: previewCount })}
              </div>
            ) : null}
            {typeof previewCount === "number" && previewCount === 0 ? (
              <div className="mt-1 text-xs text-destructive">
                {t("quiz.filtersPage.previewZero")}
              </div>
            ) : null}
            {startError ? (
              <div className="mt-2 text-sm text-destructive">{startError}</div>
            ) : null}
          </div>
          <Button size="lg" onClick={handleStart} disabled={startDisabled}>
            {startMutation.isPending
              ? t("quiz.filtersPage.starting")
              : t("quiz.filtersPage.startAction")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function FilterGroup({
  title,
  selected,
  total,
  selectedLabel,
  onClear,
  onSelectAll,
  clearLabel,
  selectAllLabel,
  children,
}: {
  title: string;
  selected: number;
  total: number;
  selectedLabel: string;
  onClear: () => void;
  onSelectAll: () => void;
  clearLabel: string;
  selectAllLabel: string;
  children: React.ReactNode;
}) {
  const allSelected = selected === total && total > 0;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <div className="flex items-center gap-2">
          {selected > 0 ? (
            <span className="text-xs text-muted-foreground">{selectedLabel}</span>
          ) : null}
          {!allSelected ? (
            <Button size="sm" variant="ghost" onClick={onSelectAll}>
              {selectAllLabel}
            </Button>
          ) : null}
          {selected > 0 ? (
            <Button size="sm" variant="ghost" onClick={onClear}>
              {clearLabel}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function SurahFilterGroup({
  title,
  selectedLabel,
  onClear,
  onSelectAll,
  clearLabel,
  selectAllLabel,
  selected,
  onToggle,
  isAr,
}: {
  title: string;
  selectedLabel: string;
  onClear: () => void;
  onSelectAll: () => void;
  clearLabel: string;
  selectAllLabel: string;
  selected: number[];
  onToggle: (num: number) => void;
  isAr: boolean;
}) {
  const [search, setSearch] = React.useState("");
  const filtered = React.useMemo(() => {
    const needle = normalizeArabic(search);
    if (!needle) return QURAN_SURAHS;
    return QURAN_SURAHS.filter((surah) => {
      const name = isAr ? surah.name.ar : surah.name.en;
      return (
        String(surah.number).includes(needle) ||
        normalizeArabic(name).includes(needle)
      );
    });
  }, [search, isAr]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <div className="flex items-center gap-2">
          {selected.length > 0 && (
            <span className="text-xs text-muted-foreground">{selectedLabel}</span>
          )}
          {selected.length < QURAN_SURAHS.length && (
            <Button size="sm" variant="ghost" onClick={onSelectAll}>{selectAllLabel}</Button>
          )}
          {selected.length > 0 && (
            <Button size="sm" variant="ghost" onClick={onClear}>{clearLabel}</Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Input
          placeholder="..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
          {filtered.map((surah) => (
            <Chip
              key={surah.number}
              label={`${surah.number}. ${isAr ? surah.name.ar : surah.name.en}`}
              selected={selected.includes(surah.number)}
              onClick={() => onToggle(surah.number)}
              full
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Chip({
  label,
  selected,
  onClick,
  compact,
  full,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  compact?: boolean;
  full?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
        compact && "min-w-[2.25rem] px-2",
        full && "w-full justify-start text-start",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background hover:border-primary/40 hover:bg-muted/40",
      )}
    >
      {label}
    </button>
  );
}
