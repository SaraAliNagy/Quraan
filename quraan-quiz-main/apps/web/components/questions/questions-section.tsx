"use client";

import * as React from "react";
import {
  SURAHS_BY_NUMBER,
  getValidSelectionOptions,
  type QuranSelectionFilter,
  type QuranSelectionOptions,
} from "@workspace/quran";
import {
  questionsService,
  toApiError,
  useCreateQuestion,
  useDeleteQuestion,
  useQuestionTypes,
  useQuestions,
  useRestoreQuestion,
  useUpdateQuestion,
} from "@workspace/api-client";
import type {
  CreateQuestionRequest,
  LocalizedText,
  Question,
  QuestionFormat,
  QuestionLevel,
  QuestionOption,
  QuestionType,
  UpdateQuestionRequest,
} from "@workspace/types";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Checkbox } from "@workspace/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { Textarea } from "@workspace/ui/components/textarea";
import { useDictionary } from "@/hooks/useDictionary";
import { downloadFile, toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/date-utils";
import { ImportQuestionsDialog } from "./import-questions-dialog";

/** Canonical CSV columns for the import template (must match the API schema). */
const CSV_TEMPLATE_HEADERS = [
  "format",
  "category",
  "level",
  "part",
  "hizb",
  "quarter",
  "surah",
  "text_ar",
  "text_en",
  "option1_ar",
  "option1_en",
  "option2_ar",
  "option2_en",
  "option3_ar",
  "option3_en",
  "option4_ar",
  "option4_en",
  "option5_ar",
  "option5_en",
  "option6_ar",
  "option6_en",
  "correct",
] as const;

type QuestionsSectionProps = {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canRestore: boolean;
  canReadQuestionTypes: boolean;
};

type FiltersState = {
  search: string;
  questionTypeId?: string;
  level?: QuestionLevel;
  format?: QuestionFormat;
  part?: number;
  hizb?: number;
  quarter?: number;
  surahNumber?: number;
};

type QuestionFormState = {
  serialNumber?: number;
  questionTypeId: string;
  level: QuestionLevel | "";
  format: QuestionFormat;
  surahNumber?: number;
  quarter?: number;
  hizb?: number;
  part?: number;
  text: LocalizedText;
  // single_choice + multi_choice options
  options: QuestionOption[];
  // single_choice
  correctAnswerIndex: number;
  // multi_choice
  correctAnswerIndices: number[];
  // yes_no
  correctBoolean: boolean | null;
};

const PAGE_SIZE = 10;
const LEVELS: QuestionLevel[] = ["easy", "medium", "hard"];
const FORMATS: QuestionFormat[] = ["yes_no", "single_choice", "multi_choice"];
const ALL_VALUE = "all";
const SINGLE_MIN_OPTIONS = 2;
const SINGLE_MAX_OPTIONS = 4;
const MULTI_MIN_OPTIONS = 2;
const MULTI_MAX_OPTIONS = 6;

type SelectionFieldKey = "part" | "hizb" | "quarter" | "surahNumber";

const SELECTION_FIELDS: SelectionFieldKey[] = [
  "part",
  "hizb",
  "quarter",
  "surahNumber",
];

const OPTIONS_KEY: Record<SelectionFieldKey, keyof QuranSelectionOptions> = {
  part: "parts",
  hizb: "hizbs",
  quarter: "quarters",
  surahNumber: "surahNumbers",
};

const createEmptyOption = (): QuestionOption => ({ ar: "", en: "" });

const createOptionsForFormat = (format: QuestionFormat): QuestionOption[] => {
  if (format === "yes_no") return [];
  if (format === "single_choice") {
    return Array.from({ length: SINGLE_MIN_OPTIONS }, createEmptyOption);
  }
  return Array.from({ length: MULTI_MIN_OPTIONS }, createEmptyOption);
};

const emptyForm = (): QuestionFormState => ({
  questionTypeId: "",
  level: "",
  format: "single_choice",
  text: { ar: "", en: "" },
  options: createOptionsForFormat("single_choice"),
  correctAnswerIndex: 0,
  correctAnswerIndices: [],
  correctBoolean: null,
});

const getErrorMessage = (error: unknown, fallback: string): string => {
  const normalized = toApiError(error);
  return normalized.message || fallback;
};

export function QuestionsSection({
  canCreate,
  canUpdate,
  canDelete,
  canRestore,
  canReadQuestionTypes,
}: QuestionsSectionProps) {
  const { t, tp, locale } = useDictionary();
  const showActions = canUpdate || canDelete;
  const [page, setPage] = React.useState(1);
  const [filters, setFilters] = React.useState<FiltersState>({ search: "" });
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [editingQuestion, setEditingQuestion] = React.useState<Question | null>(null);
  const [createForm, setCreateForm] = React.useState<QuestionFormState>(emptyForm());
  const [editForm, setEditForm] = React.useState<QuestionFormState>(emptyForm());
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  const questionsQuery = useQuestions({
    page,
    pageSize: PAGE_SIZE,
    search: filters.search.trim() || undefined,
    questionTypeId: filters.questionTypeId,
    level: filters.level,
    format: filters.format,
    part: filters.part,
    hizb: filters.hizb,
    quarter: filters.quarter,
    surahNumber: filters.surahNumber,
  });
  const deletedQuestionsQuery = useQuestions(
    { page: 1, pageSize: 5, deletedState: "deleted" },
    { enabled: canRestore }
  );
  const questionTypesQuery = useQuestionTypes(
    { page: 1, pageSize: 100 },
    { enabled: canReadQuestionTypes }
  );
  const createQuestion = useCreateQuestion();
  const updateQuestion = useUpdateQuestion();
  const deleteQuestion = useDeleteQuestion();
  const restoreQuestion = useRestoreQuestion();

  const questionTypes = React.useMemo<QuestionType[]>(
    () => questionTypesQuery.data?.items ?? [],
    [questionTypesQuery.data]
  );
  const questions = questionsQuery.data?.items ?? [];
  const deletedQuestions = deletedQuestionsQuery.data?.items ?? [];
  const pagination = questionsQuery.data?.pagination;

  const getLocalizedValue = React.useCallback(
    (value: LocalizedText) => (locale === "ar" ? value.ar : value.en),
    [locale]
  );

  const formatQuestionType = React.useCallback(
    (questionType: QuestionType) => `${questionType.name.ar} / ${questionType.name.en}`,
    []
  );

  const mapQuestionToForm = React.useCallback(
    (question: Question): QuestionFormState => {
      const base = {
        serialNumber: question.serialNumber,
        questionTypeId: question.questionType.id,
        level: question.level,
        surahNumber: question.surahNumber ?? undefined,
        quarter: question.quarter ?? undefined,
        hizb: question.hizb ?? undefined,
        part: question.part ?? undefined,
        text: { ...question.text },
      };

      if (question.format === "yes_no") {
        return {
          ...base,
          format: "yes_no",
          options: [],
          correctAnswerIndex: 0,
          correctAnswerIndices: [],
          correctBoolean: question.correctBoolean,
        };
      }
      if (question.format === "multi_choice") {
        return {
          ...base,
          format: "multi_choice",
          options: question.options.map((option) => ({ ...option })),
          correctAnswerIndex: 0,
          correctAnswerIndices: [...question.correctAnswerIndices],
          correctBoolean: null,
        };
      }
      return {
        ...base,
        format: "single_choice",
        options: question.options.map((option) => ({ ...option })),
        correctAnswerIndex: question.correctAnswerIndex,
        correctAnswerIndices: [],
        correctBoolean: null,
      };
    },
    []
  );

  const formatAnswer = React.useCallback(
    (question: Question): string => {
      if (question.format === "yes_no") {
        return question.correctBoolean
          ? t("questionBank.questions.form.yes")
          : t("questionBank.questions.form.no");
      }
      if (question.format === "multi_choice") {
        return question.correctAnswerIndices
          .map((index) => question.options[index])
          .filter((option): option is QuestionOption => Boolean(option))
          .map((option) => getLocalizedValue(option))
          .join(" / ");
      }
      const option = question.options[question.correctAnswerIndex];
      return option ? getLocalizedValue(option) : "";
    },
    [getLocalizedValue, t]
  );

  // Bidirectional selection: any of part/hizb/quarter/surah can be picked at any time.
  // Other set fields that are now inconsistent are cleared, and any field that is now
  // uniquely determined (single valid option) is auto-filled.
  const reconcileSelection = (
    selection: QuranSelectionFilter,
    lockedField: SelectionFieldKey,
  ): QuranSelectionFilter => {
    const result: QuranSelectionFilter = { ...selection };

    let stable = false;
    while (!stable) {
      stable = true;
      for (const field of SELECTION_FIELDS) {
        if (field === lockedField) continue;
        if (result[field] === undefined) continue;
        const filter = { ...result };
        delete filter[field];
        const valid = getValidSelectionOptions(filter)[OPTIONS_KEY[field]];
        if (!valid.includes(result[field] as number)) {
          delete result[field];
          stable = false;
        }
      }
    }

    let changed = true;
    while (changed) {
      changed = false;
      for (const field of SELECTION_FIELDS) {
        if (result[field] !== undefined) continue;
        const valid = getValidSelectionOptions(result)[OPTIONS_KEY[field]];
        if (valid.length === 1) {
          result[field] = valid[0];
          changed = true;
        }
      }
    }

    return result;
  };

  const applySelection = (
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>,
    field: SelectionFieldKey,
    value: number,
  ) => {
    setter((current) => {
      const next: QuranSelectionFilter = {
        part: current.part,
        hizb: current.hizb,
        quarter: current.quarter,
        surahNumber: current.surahNumber,
      };
      next[field] = value;
      const reconciled = reconcileSelection(next, field);
      return {
        ...current,
        part: reconciled.part,
        hizb: reconciled.hizb,
        quarter: reconciled.quarter,
        surahNumber: reconciled.surahNumber,
      };
    });
  };

  const handleFormatChange = (
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>,
    value: string
  ) => {
    const format = value as QuestionFormat;
    setter((current) => {
      if (current.format === format) return current;
      return {
        ...current,
        format,
        options: createOptionsForFormat(format),
        correctAnswerIndex: 0,
        correctAnswerIndices: [],
        correctBoolean: null,
      };
    });
  };

  const updateOption = (
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>,
    index: number,
    field: keyof LocalizedText,
    value: string
  ) => {
    setter((current) => {
      const options = [...current.options];
      const currentOption = options[index] ?? createEmptyOption();
      options[index] = { ...currentOption, [field]: value };
      return { ...current, options };
    });
  };

  const addMultiChoiceOption = (
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>
  ) => {
    setter((current) => {
      if (current.format !== "multi_choice") return current;
      if (current.options.length >= MULTI_MAX_OPTIONS) return current;
      return { ...current, options: [...current.options, createEmptyOption()] };
    });
  };

  const removeMultiChoiceOption = (
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>,
    index: number
  ) => {
    setter((current) => {
      if (current.format !== "multi_choice") return current;
      if (current.options.length <= MULTI_MIN_OPTIONS) return current;
      const options = current.options.filter((_, idx) => idx !== index);
      // Drop the removed index from selected correct indices, and shift remaining indices down.
      const correctAnswerIndices = current.correctAnswerIndices
        .filter((idx) => idx !== index)
        .map((idx) => (idx > index ? idx - 1 : idx));
      return { ...current, options, correctAnswerIndices };
    });
  };

  const addSingleChoiceOption = (
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>
  ) => {
    setter((current) => {
      if (current.format !== "single_choice") return current;
      if (current.options.length >= SINGLE_MAX_OPTIONS) return current;
      return { ...current, options: [...current.options, createEmptyOption()] };
    });
  };

  const removeSingleChoiceOption = (
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>,
    index: number
  ) => {
    setter((current) => {
      if (current.format !== "single_choice") return current;
      if (current.options.length <= SINGLE_MIN_OPTIONS) return current;
      const options = current.options.filter((_, idx) => idx !== index);
      // If the correct answer was removed, fall back to the first option; otherwise shift down.
      let correctAnswerIndex = current.correctAnswerIndex;
      if (correctAnswerIndex === index) {
        correctAnswerIndex = 0;
      } else if (correctAnswerIndex > index) {
        correctAnswerIndex -= 1;
      }
      return { ...current, options, correctAnswerIndex };
    });
  };

  const toggleMultiChoiceCorrect = (
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>,
    index: number,
    checked: boolean
  ) => {
    setter((current) => {
      const set = new Set(current.correctAnswerIndices);
      if (checked) set.add(index);
      else set.delete(index);
      return {
        ...current,
        correctAnswerIndices: [...set].sort((a, b) => a - b),
      };
    });
  };

  // Independent, optional Quran filters: any field can be set on its own; only
  // OTHER set fields that become inconsistent with the new pick are cleared.
  const handleFilterSelection = (field: SelectionFieldKey, raw: string) => {
    setPage(1);
    const value = raw === ALL_VALUE ? undefined : Number(raw);
    setFilters((current) => {
      const selection: QuranSelectionFilter = {
        part: current.part,
        hizb: current.hizb,
        quarter: current.quarter,
        surahNumber: current.surahNumber,
      };
      selection[field] = value;
      if (value !== undefined) {
        for (const other of SELECTION_FIELDS) {
          if (other === field || selection[other] === undefined) continue;
          const without = { ...selection };
          delete without[other];
          const valid = getValidSelectionOptions(without)[OPTIONS_KEY[other]];
          if (!valid.includes(selection[other] as number)) {
            selection[other] = undefined;
          }
        }
      }
      return {
        ...current,
        part: selection.part,
        hizb: selection.hizb,
        quarter: selection.quarter,
        surahNumber: selection.surahNumber,
      };
    });
  };

  const handleExport = async () => {
    setFeedbackError(null);
    setExporting(true);
    try {
      const blob = await questionsService.exportCsv({
        search: filters.search.trim() || undefined,
        questionTypeId: filters.questionTypeId,
        level: filters.level,
        format: filters.format,
        part: filters.part,
        hizb: filters.hizb,
        quarter: filters.quarter,
        surahNumber: filters.surahNumber,
      });
      const stamp = new Date().toISOString().slice(0, 10);
      downloadFile(`questions-${stamp}.csv`, blob);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.load")));
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadTemplate = () => {
    const sampleCategory =
      questionTypes[0]?.name.en || questionTypes[0]?.name.ar || "Tafsir";
    const exampleRows = [
      ["yes_no", sampleCategory, "easy", "", "", "", "1", "سؤال نعم/لا", "Yes/No question", "", "", "", "", "", "", "", "", "", "", "", "", "yes"],
      ["single_choice", sampleCategory, "medium", "", "", "", "2", "سؤال اختيار واحد", "Single choice question", "أ", "A", "ب", "B", "ج", "C", "", "", "", "", "", "", "2"],
      ["multi_choice", sampleCategory, "hard", "1", "", "", "", "سؤال متعدد", "Multi choice question", "أ", "A", "ب", "B", "ج", "C", "", "", "", "", "", "", "1;3"],
    ];
    downloadFile(
      "questions-template.csv",
      toCsv(CSV_TEMPLATE_HEADERS, exampleRows)
    );
  };

  const openEditDialog = (question: Question) => {
    setFeedbackError(null);
    setEditingQuestion(question);
    setEditForm(mapQuestionToForm(question));
    setEditOpen(true);
  };

  const validateForm = (form: QuestionFormState): string | null => {
    if (!form.questionTypeId || !form.level) {
      return t("questionBank.errors.completeChain");
    }
    if (!form.part && !form.surahNumber) {
      return t("questionBank.errors.selectSurahOrPart");
    }
    if (!form.text.ar.trim() || !form.text.en.trim()) {
      return t("questionBank.errors.bilingualRequired");
    }

    if (form.format === "yes_no") {
      if (form.correctBoolean === null) {
        return t("questionBank.errors.yesNoNeedsAnswer");
      }
      return null;
    }

    if (form.format === "multi_choice") {
      if (
        form.options.length < MULTI_MIN_OPTIONS ||
        form.options.length > MULTI_MAX_OPTIONS
      ) {
        return t("questionBank.errors.multiChoiceOptionsRange");
      }
      if (form.options.some((option) => !option.ar.trim() || !option.en.trim())) {
        return t("questionBank.errors.bilingualRequired");
      }
      if (form.correctAnswerIndices.length < 2) {
        return t("questionBank.errors.multiChoiceNeedsTwoCorrect");
      }
      return null;
    }

    // single_choice
    if (
      form.options.length < SINGLE_MIN_OPTIONS ||
      form.options.length > SINGLE_MAX_OPTIONS
    ) {
      return t("questionBank.errors.singleChoiceOptionsRange");
    }
    if (form.options.some((option) => !option.ar.trim() || !option.en.trim())) {
      return t("questionBank.errors.bilingualRequired");
    }
    if (
      form.correctAnswerIndex < 0 ||
      form.correctAnswerIndex >= form.options.length
    ) {
      return t("questionBank.errors.singleChoiceNeedsAnswer");
    }
    return null;
  };

  const buildPayload = (form: QuestionFormState): CreateQuestionRequest | null => {
    if (!form.level || (!form.part && !form.surahNumber)) {
      return null;
    }

    const baseFields = {
      questionTypeId: form.questionTypeId,
      level: form.level,
      ...(form.part ? { part: form.part } : {}),
      ...(form.hizb ? { hizb: form.hizb } : {}),
      ...(form.quarter ? { quarter: form.quarter } : {}),
      ...(form.surahNumber ? { surahNumber: form.surahNumber } : {}),
      text: {
        ar: form.text.ar.trim(),
        en: form.text.en.trim(),
      },
    };

    if (form.format === "yes_no") {
      if (form.correctBoolean === null) return null;
      return {
        ...baseFields,
        format: "yes_no",
        correctBoolean: form.correctBoolean,
      };
    }

    const trimmedOptions = form.options.map((option) => ({
      ar: option.ar.trim(),
      en: option.en.trim(),
    }));

    if (form.format === "multi_choice") {
      return {
        ...baseFields,
        format: "multi_choice",
        options: trimmedOptions,
        correctAnswerIndices: [...form.correctAnswerIndices].sort((a, b) => a - b),
      };
    }

    if (
      trimmedOptions.length < SINGLE_MIN_OPTIONS ||
      trimmedOptions.length > SINGLE_MAX_OPTIONS
    ) {
      return null;
    }
    return {
      ...baseFields,
      format: "single_choice",
      options: trimmedOptions,
      correctAnswerIndex: form.correctAnswerIndex,
    };
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedbackError(null);

    const validationError = validateForm(createForm);
    if (validationError) {
      setFeedbackError(validationError);
      return;
    }

    const payload = buildPayload(createForm);
    if (!payload) {
      setFeedbackError(t("questionBank.errors.completeChain"));
      return;
    }

    try {
      await createQuestion.mutateAsync(payload);
      setCreateForm(emptyForm());
      setCreateOpen(false);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingQuestion) return;

    setFeedbackError(null);
    const validationError = validateForm(editForm);
    if (validationError) {
      setFeedbackError(validationError);
      return;
    }

    const payload = buildPayload(editForm);
    if (!payload) {
      setFeedbackError(t("questionBank.errors.completeChain"));
      return;
    }

    try {
      await updateQuestion.mutateAsync({
        id: editingQuestion.id,
        payload: payload as UpdateQuestionRequest,
      });
      setEditOpen(false);
      setEditingQuestion(null);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleDelete = async (question: Question) => {
    if (!window.confirm(t("questionBank.questions.confirmDelete"))) {
      return;
    }

    setFeedbackError(null);
    try {
      await deleteQuestion.mutateAsync(question.id);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.delete")));
    }
  };

  const handleRestore = async (questionId: string) => {
    setFeedbackError(null);
    try {
      await restoreQuestion.mutateAsync(questionId);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.restore")));
    }
  };

  const renderQuestionForm = (
    mode: "create" | "edit",
    form: QuestionFormState,
    setter: React.Dispatch<React.SetStateAction<QuestionFormState>>,
    pending: boolean
  ) => {
    const formSelection: QuranSelectionFilter = {
      part: form.part,
      hizb: form.hizb,
      quarter: form.quarter,
      surahNumber: form.surahNumber,
    };
    const optionsForField = (field: SelectionFieldKey): number[] => {
      const filter = { ...formSelection };
      delete filter[field];
      return getValidSelectionOptions(filter)[OPTIONS_KEY[field]];
    };
    const partOptions = optionsForField("part");
    const hizbOptions = optionsForField("hizb");
    const quarterOptions = optionsForField("quarter");
    const surahOptions = optionsForField("surahNumber");
    const referenceLocked = Boolean(form.part || form.surahNumber);

    return (
      <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className="grid gap-2">
            <Label>{t("questionBank.questions.form.questionType")}</Label>
            <Select
              value={form.questionTypeId || undefined}
              onValueChange={(value) =>
                setter((current) => ({ ...current, questionTypeId: value }))
              }
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={t("questionBank.questions.form.questionTypePlaceholder")}
                />
              </SelectTrigger>
              <SelectContent>
                {questionTypes.map((questionType) => (
                  <SelectItem key={questionType.id} value={questionType.id}>
                    {formatQuestionType(questionType)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>{t("questionBank.questions.form.level")}</Label>
            <Select
              value={form.level || undefined}
              onValueChange={(value) =>
                setter((current) => ({
                  ...current,
                  level: value as QuestionLevel,
                }))
              }
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={t("questionBank.questions.form.levelPlaceholder")}
                />
              </SelectTrigger>
              <SelectContent>
                {LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {t(`questionBank.questions.levels.${level}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>{t("questionBank.questions.form.format")}</Label>
            <Select
              value={form.format}
              onValueChange={(value) => handleFormatChange(setter, value)}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={t("questionBank.questions.form.formatPlaceholder")}
                />
              </SelectTrigger>
              <SelectContent>
                {FORMATS.map((format) => (
                  <SelectItem key={format} value={format}>
                    {t(`questionBank.questions.form.formats.${format}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <p className="mb-3 text-sm text-muted-foreground">
            {t("questionBank.questions.form.selectionHelp")}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="grid gap-2">
              <Label>{t("questionBank.questions.form.part")}</Label>
              <Select
                value={form.part ? String(form.part) : undefined}
                onValueChange={(value) =>
                  applySelection(setter, "part", Number(value))
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t("questionBank.questions.form.partPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {partOptions.map((part) => (
                    <SelectItem key={part} value={String(part)}>
                      {part}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>{t("questionBank.questions.form.hizb")}</Label>
              <Select
                value={form.hizb ? String(form.hizb) : undefined}
                onValueChange={(value) =>
                  applySelection(setter, "hizb", Number(value))
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t("questionBank.questions.form.hizbPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {hizbOptions.map((hizb) => (
                    <SelectItem key={hizb} value={String(hizb)}>
                      {hizb}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>{t("questionBank.questions.form.quarter")}</Label>
              <Select
                value={form.quarter ? String(form.quarter) : undefined}
                onValueChange={(value) =>
                  applySelection(setter, "quarter", Number(value))
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t("questionBank.questions.form.quarterPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {quarterOptions.map((quarter) => (
                    <SelectItem key={quarter} value={String(quarter)}>
                      {quarter}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>{t("questionBank.questions.form.surah")}</Label>
              <Select
                value={form.surahNumber ? String(form.surahNumber) : undefined}
                onValueChange={(value) =>
                  applySelection(setter, "surahNumber", Number(value))
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t("questionBank.questions.form.surahPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {surahOptions.map((surahNumber) => {
                    const surah = SURAHS_BY_NUMBER.get(surahNumber);
                    return (
                      <SelectItem key={surahNumber} value={String(surahNumber)}>
                        {surahNumber}. {surah?.name.ar} / {surah?.name.en}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {mode === "edit" && form.serialNumber ? (
          <div className="grid gap-2 sm:max-w-xs">
            <Label htmlFor="question-serial-number">
              {t("questionBank.questions.form.serialNumber")}
            </Label>
            <Input id="question-serial-number" value={String(form.serialNumber)} readOnly />
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={`${mode}-question-ar`}>
              {t("questionBank.questions.form.questionArabic")}
            </Label>
            <Textarea
              id={`${mode}-question-ar`}
              value={form.text.ar}
              onChange={(event) =>
                setter((current) => ({
                  ...current,
                  text: { ...current.text, ar: event.target.value },
                }))
              }
              disabled={!referenceLocked}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`${mode}-question-en`}>
              {t("questionBank.questions.form.questionEnglish")}
            </Label>
            <Textarea
              id={`${mode}-question-en`}
              value={form.text.en}
              onChange={(event) =>
                setter((current) => ({
                  ...current,
                  text: { ...current.text, en: event.target.value },
                }))
              }
              disabled={!referenceLocked}
              required
            />
          </div>
        </div>

        {form.format === "yes_no" ? (
          <div className="grid gap-2">
            <Label>{t("questionBank.questions.form.correctAnswerYesNo")}</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={form.correctBoolean === true ? "default" : "outline"}
                onClick={() =>
                  setter((current) => ({ ...current, correctBoolean: true }))
                }
                disabled={!referenceLocked}
              >
                {t("questionBank.questions.form.yes")}
              </Button>
              <Button
                type="button"
                variant={form.correctBoolean === false ? "default" : "outline"}
                onClick={() =>
                  setter((current) => ({ ...current, correctBoolean: false }))
                }
                disabled={!referenceLocked}
              >
                {t("questionBank.questions.form.no")}
              </Button>
            </div>
          </div>
        ) : null}

        {form.format === "single_choice" ? (
          <>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>{t("questionBank.questions.form.correctAnswer")}</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => addSingleChoiceOption(setter)}
                  disabled={
                    !referenceLocked ||
                    form.options.length >= SINGLE_MAX_OPTIONS
                  }
                >
                  {t("questionBank.questions.form.addOption")}
                </Button>
              </div>
              <div className="grid gap-4">
                {form.options.map((option, index) => (
                  <div key={index} className="rounded-lg border p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-medium">
                        {tp("questionBank.questions.form.optionNumber", { number: index + 1 })}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeSingleChoiceOption(setter, index)}
                        disabled={
                          !referenceLocked ||
                          form.options.length <= SINGLE_MIN_OPTIONS
                        }
                      >
                        {t("questionBank.questions.form.removeOption")}
                      </Button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="grid gap-2">
                        <Label htmlFor={`${mode}-option-ar-${index}`}>
                          {t("questionBank.questions.form.optionArabic")}
                        </Label>
                        <Input
                          id={`${mode}-option-ar-${index}`}
                          value={option.ar}
                          onChange={(event) =>
                            updateOption(setter, index, "ar", event.target.value)
                          }
                          disabled={!referenceLocked}
                          required
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`${mode}-option-en-${index}`}>
                          {t("questionBank.questions.form.optionEnglish")}
                        </Label>
                        <Input
                          id={`${mode}-option-en-${index}`}
                          value={option.en}
                          onChange={(event) =>
                            updateOption(setter, index, "en", event.target.value)
                          }
                          disabled={!referenceLocked}
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-2 sm:max-w-xs">
              <Label>{t("questionBank.questions.form.correctAnswer")}</Label>
              <Select
                value={String(form.correctAnswerIndex)}
                onValueChange={(value) =>
                  setter((current) => ({
                    ...current,
                    correctAnswerIndex: Number(value),
                  }))
                }
                disabled={!referenceLocked}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t("questionBank.questions.form.correctAnswerPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {form.options.map((_, index) => (
                    <SelectItem key={index} value={String(index)}>
                      {tp("questionBank.questions.form.optionNumber", { number: index + 1 })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        ) : null}

        {form.format === "multi_choice" ? (
          <>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>{t("questionBank.questions.form.correctAnswerMulti")}</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => addMultiChoiceOption(setter)}
                  disabled={
                    !referenceLocked || form.options.length >= MULTI_MAX_OPTIONS
                  }
                >
                  {t("questionBank.questions.form.addOption")}
                </Button>
              </div>
              <div className="grid gap-4">
                {form.options.map((option, index) => {
                  const isChecked = form.correctAnswerIndices.includes(index);
                  return (
                    <div key={index} className="rounded-lg border p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id={`${mode}-multi-correct-${index}`}
                            checked={isChecked}
                            onCheckedChange={(checked) =>
                              toggleMultiChoiceCorrect(
                                setter,
                                index,
                                checked === true
                              )
                            }
                            disabled={!referenceLocked}
                          />
                          <Label
                            htmlFor={`${mode}-multi-correct-${index}`}
                            className="text-sm font-medium"
                          >
                            {tp("questionBank.questions.form.optionNumber", {
                              number: index + 1,
                            })}
                          </Label>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => removeMultiChoiceOption(setter, index)}
                          disabled={
                            !referenceLocked ||
                            form.options.length <= MULTI_MIN_OPTIONS
                          }
                        >
                          {t("questionBank.questions.form.removeOption")}
                        </Button>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                          <Label htmlFor={`${mode}-multi-option-ar-${index}`}>
                            {t("questionBank.questions.form.optionArabic")}
                          </Label>
                          <Input
                            id={`${mode}-multi-option-ar-${index}`}
                            value={option.ar}
                            onChange={(event) =>
                              updateOption(setter, index, "ar", event.target.value)
                            }
                            disabled={!referenceLocked}
                            required
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor={`${mode}-multi-option-en-${index}`}>
                            {t("questionBank.questions.form.optionEnglish")}
                          </Label>
                          <Input
                            id={`${mode}-multi-option-en-${index}`}
                            value={option.en}
                            onChange={(event) =>
                              updateOption(setter, index, "en", event.target.value)
                            }
                            disabled={!referenceLocked}
                            required
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : null}

        {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
        <DialogFooter>
          <Button
            variant="outline"
            type="button"
            onClick={() => (mode === "create" ? setCreateOpen(false) : setEditOpen(false))}
          >
            {t("iam.actions.cancel")}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? t("iam.actions.saving") : t(`iam.actions.${mode === "create" ? "create" : "save"}`)}
          </Button>
        </DialogFooter>
      </>
    );
  };

  const filterSelection: QuranSelectionFilter = {
    part: filters.part,
    hizb: filters.hizb,
    quarter: filters.quarter,
    surahNumber: filters.surahNumber,
  };
  const filterOptionsFor = (field: SelectionFieldKey): number[] => {
    const without = { ...filterSelection };
    delete without[field];
    return getValidSelectionOptions(without)[OPTIONS_KEY[field]];
  };
  const filterPartOptions = filterOptionsFor("part");
  const filterHizbOptions = filterOptionsFor("hizb");
  const filterQuarterOptions = filterOptionsFor("quarter");
  const filterSurahOptions = filterOptionsFor("surahNumber");

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{t("questionBank.questions.title")}</CardTitle>
              <CardDescription>{t("questionBank.questions.subtitle")}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => void handleExport()}
                disabled={exporting}
              >
                {exporting
                  ? t("questionBank.questions.exporting")
                  : t("questionBank.questions.export")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleDownloadTemplate}
              >
                {t("questionBank.questions.downloadTemplate")}
              </Button>
              {canCreate && canReadQuestionTypes && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setImportOpen(true)}
                >
                  {t("questionBank.questions.import")}
                </Button>
              )}
              {canCreate && canReadQuestionTypes && (
                <Button
                  size="sm"
                  onClick={() => {
                    setFeedbackError(null);
                    setCreateForm(emptyForm());
                    setCreateOpen(true);
                  }}
                >
                  {t("questionBank.questions.createAction")}
                </Button>
              )}
            </div>
          </div>

          <Input
            value={filters.search}
            onChange={(event) => {
              setPage(1);
              setFilters((current) => ({ ...current, search: event.target.value }));
            }}
            placeholder={t("questionBank.searchPlaceholder")}
          />

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            <Select
              value={filters.questionTypeId ?? ALL_VALUE}
              onValueChange={(value) => {
                setPage(1);
                setFilters((current) => ({
                  ...current,
                  questionTypeId: value === ALL_VALUE ? undefined : value,
                }));
              }}
              disabled={!canReadQuestionTypes}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("questionBank.questions.filters.allQuestionTypes")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>
                  {t("questionBank.questions.filters.allQuestionTypes")}
                </SelectItem>
                {questionTypes.map((questionType) => (
                  <SelectItem key={questionType.id} value={questionType.id}>
                    {formatQuestionType(questionType)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.format ?? ALL_VALUE}
              onValueChange={(value) => {
                setPage(1);
                setFilters((current) => ({
                  ...current,
                  format:
                    value === ALL_VALUE ? undefined : (value as QuestionFormat),
                }));
              }}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={t("questionBank.questions.filters.allFormats")}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>
                  {t("questionBank.questions.filters.allFormats")}
                </SelectItem>
                {FORMATS.map((format) => (
                  <SelectItem key={format} value={format}>
                    {t(`questionBank.questions.form.formats.${format}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.level ?? ALL_VALUE}
              onValueChange={(value) => {
                setPage(1);
                setFilters((current) => ({
                  ...current,
                  level: value === ALL_VALUE ? undefined : (value as QuestionLevel),
                }));
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("questionBank.questions.filters.allLevels")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>
                  {t("questionBank.questions.filters.allLevels")}
                </SelectItem>
                {LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {t(`questionBank.questions.levels.${level}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.part ? String(filters.part) : ALL_VALUE}
              onValueChange={(value) => handleFilterSelection("part", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("questionBank.questions.filters.allParts")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>
                  {t("questionBank.questions.filters.allParts")}
                </SelectItem>
                {filterPartOptions.map((part) => (
                  <SelectItem key={part} value={String(part)}>
                    {part}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.hizb ? String(filters.hizb) : ALL_VALUE}
              onValueChange={(value) => handleFilterSelection("hizb", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("questionBank.questions.filters.allHizbs")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>
                  {t("questionBank.questions.filters.allHizbs")}
                </SelectItem>
                {filterHizbOptions.map((hizb) => (
                  <SelectItem key={hizb} value={String(hizb)}>
                    {hizb}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.quarter ? String(filters.quarter) : ALL_VALUE}
              onValueChange={(value) => handleFilterSelection("quarter", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("questionBank.questions.filters.allQuarters")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>
                  {t("questionBank.questions.filters.allQuarters")}
                </SelectItem>
                {filterQuarterOptions.map((quarter) => (
                  <SelectItem key={quarter} value={String(quarter)}>
                    {quarter}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.surahNumber ? String(filters.surahNumber) : ALL_VALUE}
              onValueChange={(value) =>
                handleFilterSelection("surahNumber", value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder={t("questionBank.questions.filters.allSurahs")} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value={ALL_VALUE}>
                  {t("questionBank.questions.filters.allSurahs")}
                </SelectItem>
                {filterSurahOptions.map((surahNumber) => {
                  const surah = SURAHS_BY_NUMBER.get(surahNumber);
                  return (
                    <SelectItem key={surahNumber} value={String(surahNumber)}>
                      {surah?.name.ar} / {surah?.name.en}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
          {questionsQuery.isError && (
            <p className="text-sm text-destructive">{t("iam.errors.load")}</p>
          )}
          {!questionsQuery.isLoading && !questionsQuery.isError && (
            <p className="text-sm font-medium text-muted-foreground">
              {tp("questionBank.questions.totalCount", {
                count: pagination?.total ?? 0,
              })}
            </p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("questionBank.questions.columns.serialNumber")}</TableHead>
                <TableHead>{t("questionBank.questions.columns.questionType")}</TableHead>
                <TableHead>{t("questionBank.questions.columns.level")}</TableHead>
                <TableHead>{t("questionBank.questions.columns.format")}</TableHead>
                <TableHead>{t("questionBank.questions.columns.reference")}</TableHead>
                <TableHead>{t("questionBank.questions.columns.question")}</TableHead>
                <TableHead>{t("questionBank.questions.columns.correctAnswer")}</TableHead>
                <TableHead>{t("questionBank.questions.columns.createdAt")}</TableHead>
                <TableHead>{t("questionBank.questions.columns.createdBy")}</TableHead>
                {showActions && (
                  <TableHead className="text-right">
                    {t("questionBank.questions.columns.actions")}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {questionsQuery.isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={showActions ? 10 : 9}
                    className="text-muted-foreground"
                  >
                    {t("questionBank.loading")}
                  </TableCell>
                </TableRow>
              ) : questions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={showActions ? 10 : 9}
                    className="text-muted-foreground"
                  >
                    {t("questionBank.empty")}
                  </TableCell>
                </TableRow>
              ) : (
                questions.map((question) => (
                  <TableRow key={question.id}>
                    <TableCell className="font-medium">{question.serialNumber}</TableCell>
                    <TableCell>{formatQuestionType(question.questionType)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {t(`questionBank.questions.levels.${question.level}`)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {t(`questionBank.questions.form.formats.${question.format}`)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {question.part ? <div>P{question.part}</div> : null}
                      {question.hizb ? <div>H{question.hizb}</div> : null}
                      {question.quarter ? <div>Q{question.quarter}</div> : null}
                      {question.surah ? <div>{question.surah.name.ar}</div> : null}
                    </TableCell>
                    <TableCell className="max-w-[320px]">
                      <div className="space-y-1">
                        <p className="line-clamp-2 text-sm font-medium">
                          {getLocalizedValue(question.text)}
                        </p>
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {locale === "ar" ? question.text.en : question.text.ar}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[220px]">
                      {formatAnswer(question)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(question.createdAt, locale)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {question.createdByName ??
                        t("questionBank.questions.system")}
                    </TableCell>
                    {showActions && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {canUpdate && canReadQuestionTypes && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditDialog(question)}
                            >
                              {t("iam.actions.edit")}
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="outline-destructive"
                              onClick={() => void handleDelete(question)}
                            >
                              {t("iam.actions.delete")}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {t("iam.pagination.page")} {pagination?.page ?? 1}/
              {pagination?.totalPages ?? 1}
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={!pagination || pagination.page <= 1}
              >
                {t("iam.pagination.previous")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPage((current) => current + 1)}
                disabled={!pagination || pagination.page >= pagination.totalPages}
              >
                {t("iam.pagination.next")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {canRestore && (
        <Card>
          <CardHeader>
            <CardTitle>{t("questionBank.questions.deletedTitle")}</CardTitle>
            <CardDescription>{t("questionBank.questions.deletedBody")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {deletedQuestionsQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">{t("questionBank.loading")}</p>
            ) : deletedQuestions.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("questionBank.empty")}</p>
            ) : (
              deletedQuestions.map((question) => (
                <div
                  key={question.id}
                  className="flex items-center justify-between rounded-md border px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      #{question.serialNumber} - {getLocalizedValue(question.text)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {question.surah?.name.ar ?? `#${question.part ?? "-"}`} /{" "}
                      {question.questionType.name.en}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleRestore(question.id)}
                  >
                    {t("iam.actions.restore")}
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      <ImportQuestionsDialog open={importOpen} onOpenChange={setImportOpen} />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{t("questionBank.questions.createTitle")}</DialogTitle>
            <DialogDescription>
              {t("questionBank.questions.createDescription")}
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleCreate}>
            {renderQuestionForm("create", createForm, setCreateForm, createQuestion.isPending)}
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{t("questionBank.questions.editTitle")}</DialogTitle>
            <DialogDescription>
              {t("questionBank.questions.editDescription")}
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleUpdate}>
            {renderQuestionForm("edit", editForm, setEditForm, updateQuestion.isPending)}
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
