"use client";

import * as React from "react";
import {
  toApiError,
  useGeneralSettings,
  useUpdateGeneralSettings,
} from "@workspace/api-client";
import {
  MAX_GROUPS_PER_END_USER_MAX,
  MAX_GROUPS_PER_END_USER_MIN,
  MAX_GROUPS_PER_OWNER_MAX,
  MAX_GROUPS_PER_OWNER_MIN,
  MAX_MEMBERS_PER_GROUP_MAX,
  MAX_MEMBERS_PER_GROUP_MIN,
  QUIZ_QUESTIONS_COUNT_MAX,
  QUIZ_QUESTIONS_COUNT_MIN,
  type AllowedQuizFilterKey,
  type AllowedQuizFilters,
  type GeneralSettings,
} from "@workspace/types";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Separator } from "@workspace/ui/components/separator";
import { Switch } from "@workspace/ui/components/switch";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { hasAnyCapability, hasCapability } from "@/lib/auth/capabilities";

const FILTER_KEYS: AllowedQuizFilterKey[] = [
  "questionType",
  "level",
  "part",
  "hizb",
  "quarter",
  "surah",
];

type FormState = {
  allowedFilters: AllowedQuizFilters;
  quizQuestionsCount: number;
  questionTimeSeconds: number;
  allowGoBack: boolean;
  maxMembersPerGroup: number;
  maxGroupsPerOwner: number;
  maxGroupsPerEndUser: number;
};

const toFormState = (settings: GeneralSettings): FormState => ({
  allowedFilters: { ...settings.allowedFilters },
  quizQuestionsCount: settings.quizQuestionsCount,
  questionTimeSeconds: settings.questionTimeSeconds ?? 0,
  allowGoBack: settings.allowGoBack ?? true,
  maxMembersPerGroup: settings.maxMembersPerGroup ?? 30,
  maxGroupsPerOwner: settings.maxGroupsPerOwner ?? 10,
  maxGroupsPerEndUser: settings.maxGroupsPerEndUser ?? 5,
});

const isFormDirty = (a: FormState, b: FormState): boolean => {
  if (a.quizQuestionsCount !== b.quizQuestionsCount) return true;
  if (a.questionTimeSeconds !== b.questionTimeSeconds) return true;
  if (a.allowGoBack !== b.allowGoBack) return true;
  if (a.maxMembersPerGroup !== b.maxMembersPerGroup) return true;
  if (a.maxGroupsPerOwner !== b.maxGroupsPerOwner) return true;
  if (a.maxGroupsPerEndUser !== b.maxGroupsPerEndUser) return true;
  return FILTER_KEYS.some(
    (key) => a.allowedFilters[key] !== b.allowedFilters[key]
  );
};

const clampInt = (raw: string, min: number, max: number): number => {
  const v = Number.parseInt(raw, 10);
  if (Number.isNaN(v)) return min;
  return Math.max(min, Math.min(max, v));
};

const isCountValid = (count: number): boolean =>
  Number.isInteger(count) &&
  count >= QUIZ_QUESTIONS_COUNT_MIN &&
  count <= QUIZ_QUESTIONS_COUNT_MAX;

export function GeneralSettingsHub() {
  const { t, tp } = useDictionary();
  const { status, user } = useAuth();

  const canRead = hasAnyCapability(user, ["settings.read", "settings.update"]);
  const canUpdate = hasCapability(user, "settings.update");

  const settingsQuery = useGeneralSettings({ enabled: canRead });
  const updateSettings = useUpdateGeneralSettings();

  const [form, setForm] = React.useState<FormState | null>(null);
  const [baseline, setBaseline] = React.useState<FormState | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    if (settingsQuery.data) {
      const next = toFormState(settingsQuery.data);
      setForm(next);
      setBaseline(next);
    }
  }, [settingsQuery.data]);

  if (status === "loading") {
    return (
      <Card>
        <CardContent className="py-8 text-sm text-muted-foreground">
          {t("settings.loading")}
        </CardContent>
      </Card>
    );
  }

  if (!canRead) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.title")}</CardTitle>
          <CardDescription>{t("settings.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {t("settings.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const dirty = form && baseline ? isFormDirty(form, baseline) : false;
  const countValid = form ? isCountValid(form.quizQuestionsCount) : true;
  const formDisabled = !canUpdate;

  const handleToggleFilter = (key: AllowedQuizFilterKey, value: boolean) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setForm((current) =>
      current
        ? {
            ...current,
            allowedFilters: { ...current.allowedFilters, [key]: value },
          }
        : current
    );
  };

  const handleToggleAllFilters = (value: boolean) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setForm((current) =>
      current
        ? {
            ...current,
            allowedFilters: FILTER_KEYS.reduce(
              (acc, key) => ({ ...acc, [key]: value }),
              {} as AllowedQuizFilters
            ),
          }
        : current
    );
  };

  const allFiltersEnabled = form
    ? FILTER_KEYS.every((key) => form.allowedFilters[key])
    : false;

  const handleCountChange = (value: string) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    const parsed = Number.parseInt(value, 10);
    setForm((current) =>
      current
        ? {
            ...current,
            quizQuestionsCount: Number.isNaN(parsed) ? 0 : parsed,
          }
        : current
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || !baseline || !dirty || !countValid) return;

    setFeedbackError(null);
    setFeedbackSuccess(null);

    try {
      const updated = await updateSettings.mutateAsync({
        allowedFilters: form.allowedFilters,
        quizQuestionsCount: form.quizQuestionsCount,
        questionTimeSeconds: form.questionTimeSeconds,
        allowGoBack: form.allowGoBack,
        maxMembersPerGroup: form.maxMembersPerGroup,
        maxGroupsPerOwner: form.maxGroupsPerOwner,
        maxGroupsPerEndUser: form.maxGroupsPerEndUser,
      });
      const next = toFormState(updated);
      setForm(next);
      setBaseline(next);
      setFeedbackSuccess(t("settings.saveSuccess"));
    } catch (error) {
      const apiError = toApiError(error);
      setFeedbackError(apiError.message || t("settings.saveError"));
    }
  };

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.title")}</CardTitle>
          <CardDescription>{t("settings.subtitle")}</CardDescription>
        </CardHeader>
      </Card>

      {settingsQuery.isLoading || !form ? (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">
            {t("settings.loading")}
          </CardContent>
        </Card>
      ) : settingsQuery.isError ? (
        <Card>
          <CardContent className="py-8 text-sm text-destructive">
            {t("settings.loadError")}
          </CardContent>
        </Card>
      ) : (
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div className="grid gap-1.5">
                <CardTitle>{t("settings.filtersSection.title")}</CardTitle>
                <CardDescription>
                  {t("settings.filtersSection.description")}
                </CardDescription>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Label
                  htmlFor="filter-toggle-all"
                  className="text-xs text-muted-foreground"
                >
                  {t("settings.filtersSection.toggleAllLabel")}
                </Label>
                <Switch
                  id="filter-toggle-all"
                  checked={allFiltersEnabled}
                  onCheckedChange={handleToggleAllFilters}
                  disabled={formDisabled}
                />
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              {FILTER_KEYS.map((key, index) => (
                <React.Fragment key={key}>
                  {index > 0 && <Separator />}
                  <div className="flex items-start justify-between gap-4">
                    <div className="grid gap-1">
                      <Label
                        htmlFor={`filter-${key}`}
                        className="text-sm font-medium"
                      >
                        {t(`settings.filters.${key}.label`)}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {t(`settings.filters.${key}.description`)}
                      </p>
                    </div>
                    <Switch
                      id={`filter-${key}`}
                      checked={form.allowedFilters[key]}
                      onCheckedChange={(value) => handleToggleFilter(key, value)}
                      disabled={formDisabled}
                    />
                  </div>
                </React.Fragment>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("settings.quizSection.title")}</CardTitle>
              <CardDescription>
                {t("settings.quizSection.description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              {/* Question count */}
              <div className="grid gap-2">
                <Label htmlFor="quiz-questions-count">
                  {t("settings.questionCount.label")}
                </Label>
                <Input
                  id="quiz-questions-count"
                  type="number"
                  inputMode="numeric"
                  min={QUIZ_QUESTIONS_COUNT_MIN}
                  max={QUIZ_QUESTIONS_COUNT_MAX}
                  step={1}
                  value={form.quizQuestionsCount}
                  onChange={(event) => handleCountChange(event.target.value)}
                  disabled={formDisabled}
                  className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">
                  {tp("settings.questionCount.helper", {
                    min: QUIZ_QUESTIONS_COUNT_MIN,
                    max: QUIZ_QUESTIONS_COUNT_MAX,
                  })}
                </p>
              </div>
              <Separator />
              {/* Timer per question */}
              <div className="grid gap-2">
                <Label htmlFor="question-time-seconds">
                  {t("settings.questionTime.label")}
                </Label>
                <Input
                  id="question-time-seconds"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={300}
                  step={5}
                  value={form.questionTimeSeconds}
                  onChange={(e) => {
                    const v = Number.parseInt(e.target.value, 10);
                    setFeedbackError(null);
                    setFeedbackSuccess(null);
                    setForm((c) => c ? { ...c, questionTimeSeconds: Number.isNaN(v) ? 0 : Math.max(0, Math.min(300, v)) } : c);
                  }}
                  disabled={formDisabled}
                  className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">
                  {t("settings.questionTime.helper")}
                </p>
              </div>
              <Separator />
              {/* Allow go back */}
              <div className="flex items-start justify-between gap-4">
                <div className="grid gap-1">
                  <Label htmlFor="allow-go-back" className="text-sm font-medium">
                    {t("settings.allowGoBack.label")}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {t("settings.allowGoBack.description")}
                  </p>
                </div>
                <Switch
                  id="allow-go-back"
                  checked={form.allowGoBack}
                  onCheckedChange={(v) => {
                    setFeedbackError(null);
                    setFeedbackSuccess(null);
                    setForm((c) => c ? { ...c, allowGoBack: v } : c);
                  }}
                  disabled={formDisabled}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("settings.groupSection.title")}</CardTitle>
              <CardDescription>
                {t("settings.groupSection.description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="grid gap-2">
                <Label htmlFor="max-members-per-group">
                  {t("settings.maxMembersPerGroup.label")}
                </Label>
                <Input
                  id="max-members-per-group"
                  type="number"
                  inputMode="numeric"
                  min={MAX_MEMBERS_PER_GROUP_MIN}
                  max={MAX_MEMBERS_PER_GROUP_MAX}
                  step={1}
                  value={form.maxMembersPerGroup}
                  onChange={(e) => {
                    setFeedbackError(null);
                    setFeedbackSuccess(null);
                    setForm((c) =>
                      c
                        ? {
                            ...c,
                            maxMembersPerGroup: clampInt(
                              e.target.value,
                              MAX_MEMBERS_PER_GROUP_MIN,
                              MAX_MEMBERS_PER_GROUP_MAX
                            ),
                          }
                        : c
                    );
                  }}
                  disabled={formDisabled}
                  className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">
                  {tp("settings.maxMembersPerGroup.helper", {
                    min: MAX_MEMBERS_PER_GROUP_MIN,
                    max: MAX_MEMBERS_PER_GROUP_MAX,
                  })}
                </p>
              </div>
              <Separator />
              <div className="grid gap-2">
                <Label htmlFor="max-groups-per-owner">
                  {t("settings.maxGroupsPerOwner.label")}
                </Label>
                <Input
                  id="max-groups-per-owner"
                  type="number"
                  inputMode="numeric"
                  min={MAX_GROUPS_PER_OWNER_MIN}
                  max={MAX_GROUPS_PER_OWNER_MAX}
                  step={1}
                  value={form.maxGroupsPerOwner}
                  onChange={(e) => {
                    setFeedbackError(null);
                    setFeedbackSuccess(null);
                    setForm((c) =>
                      c
                        ? {
                            ...c,
                            maxGroupsPerOwner: clampInt(
                              e.target.value,
                              MAX_GROUPS_PER_OWNER_MIN,
                              MAX_GROUPS_PER_OWNER_MAX
                            ),
                          }
                        : c
                    );
                  }}
                  disabled={formDisabled}
                  className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">
                  {tp("settings.maxGroupsPerOwner.helper", {
                    min: MAX_GROUPS_PER_OWNER_MIN,
                    max: MAX_GROUPS_PER_OWNER_MAX,
                  })}
                </p>
              </div>
              <Separator />
              <div className="grid gap-2">
                <Label htmlFor="max-groups-per-end-user">
                  {t("settings.maxGroupsPerEndUser.label")}
                </Label>
                <Input
                  id="max-groups-per-end-user"
                  type="number"
                  inputMode="numeric"
                  min={MAX_GROUPS_PER_END_USER_MIN}
                  max={MAX_GROUPS_PER_END_USER_MAX}
                  step={1}
                  value={form.maxGroupsPerEndUser}
                  onChange={(e) => {
                    setFeedbackError(null);
                    setFeedbackSuccess(null);
                    setForm((c) =>
                      c
                        ? {
                            ...c,
                            maxGroupsPerEndUser: clampInt(
                              e.target.value,
                              MAX_GROUPS_PER_END_USER_MIN,
                              MAX_GROUPS_PER_END_USER_MAX
                            ),
                          }
                        : c
                    );
                  }}
                  disabled={formDisabled}
                  className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">
                  {tp("settings.maxGroupsPerEndUser.helper", {
                    min: MAX_GROUPS_PER_END_USER_MIN,
                    max: MAX_GROUPS_PER_END_USER_MAX,
                  })}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                {feedbackError && (
                  <span className="text-destructive">{feedbackError}</span>
                )}
                {feedbackSuccess && !feedbackError && (
                  <span className="text-muted-foreground">
                    {feedbackSuccess}
                  </span>
                )}
              </div>
              {canUpdate && (
                <Button
                  type="submit"
                  disabled={
                    !dirty || !countValid || updateSettings.isPending
                  }
                >
                  {updateSettings.isPending
                    ? t("settings.saving")
                    : t("settings.save")}
                </Button>
              )}
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  );
}
