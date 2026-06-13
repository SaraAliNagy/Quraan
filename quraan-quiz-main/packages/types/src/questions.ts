import type { LocalizedText } from "./localized";

export type QuestionLevel = "easy" | "medium" | "hard";

export type QuestionFormat = "yes_no" | "single_choice" | "multi_choice";

export type QuestionOption = LocalizedText;

/**
 * 2–4 options for single_choice, 2–6 options for multi_choice.
 * The exact bounds are enforced by the API/UI validators rather than the type.
 */
export type QuestionOptions = QuestionOption[];

export type QuestionSurah = {
  number: number;
  name: LocalizedText;
};

export type QuestionType = {
  id: string;
  name: LocalizedText;
  createdAt?: string;
  updatedAt?: string;
};

type QuestionBase = {
  id: string;
  serialNumber: number;
  level: QuestionLevel;
  part: number | null;
  hizb: number | null;
  quarter: number | null;
  surahNumber: number | null;
  surah: QuestionSurah | null;
  questionType: QuestionType;
  text: LocalizedText;
  status: string;
  isDeleted: boolean;
  deletedAt?: string;
  deletedBy?: string;
  createdBy: string;
  /** Resolved display name of the creating user; absent for seeded/system rows. */
  createdByName?: string;
  modifiedBy: string;
  createdAt: string;
  modifiedAt: string;
};

export type YesNoQuestion = QuestionBase & {
  format: "yes_no";
  correctBoolean: boolean;
};

export type SingleChoiceQuestion = QuestionBase & {
  format: "single_choice";
  options: QuestionOptions;
  correctAnswerIndex: number;
};

export type MultiChoiceQuestion = QuestionBase & {
  format: "multi_choice";
  options: QuestionOption[];
  correctAnswerIndices: number[];
};

export type Question = YesNoQuestion | SingleChoiceQuestion | MultiChoiceQuestion;

export type QuestionTypeQueryParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
};

export type DeletedStateFilter = "active" | "deleted" | "all";

export type QuestionQueryParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  serialNumber?: number;
  level?: QuestionLevel;
  format?: QuestionFormat;
  questionTypeId?: string;
  part?: number;
  hizb?: number;
  quarter?: number;
  surahNumber?: number;
  deletedState?: DeletedStateFilter;
};

export type CreateQuestionTypeRequest = {
  name: LocalizedText;
};

export type UpdateQuestionTypeRequest = Partial<CreateQuestionTypeRequest>;

type CreateQuestionBase = {
  level: QuestionLevel;
  part?: number;
  hizb?: number;
  quarter?: number;
  surahNumber?: number;
  questionTypeId: string;
  text: LocalizedText;
};

export type CreateYesNoQuestionRequest = CreateQuestionBase & {
  format: "yes_no";
  correctBoolean: boolean;
};

export type CreateSingleChoiceQuestionRequest = CreateQuestionBase & {
  format: "single_choice";
  options: QuestionOptions;
  correctAnswerIndex: number;
};

export type CreateMultiChoiceQuestionRequest = CreateQuestionBase & {
  format: "multi_choice";
  options: QuestionOption[];
  correctAnswerIndices: number[];
};

export type CreateQuestionRequest =
  | CreateYesNoQuestionRequest
  | CreateSingleChoiceQuestionRequest
  | CreateMultiChoiceQuestionRequest;

export type UpdateQuestionRequest = Partial<
  CreateQuestionBase & {
    format: QuestionFormat;
    options: QuestionOption[];
    correctAnswerIndex: number;
    correctAnswerIndices: number[];
    correctBoolean: boolean;
  }
>;

/**
 * One raw CSV row for bulk import (papaparse with header:true). Keys match the
 * canonical CSV columns; the API interprets and validates each cell.
 */
export type ImportQuestionRow = Record<string, string>;

export type BulkImportQuestionsRequest = {
  items: ImportQuestionRow[];
};

export type BulkImportQuestionsResult = {
  created: number;
  failed: Array<{ row: number; error: string }>;
};
