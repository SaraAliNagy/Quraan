import type { AuthPayload } from "./auth";
import type { LocalizedText } from "./localized";
import type {
  QuestionFormat,
  QuestionLevel,
  QuestionSurah,
  QuestionType,
} from "./questions";

export type QuizAttemptStatus = "in_progress" | "submitted";

export type QuizFilters = {
  questionTypeIds?: string[];
  levels?: QuestionLevel[];
  parts?: number[];
  hizbs?: number[];
  quarters?: number[];
  surahNumbers?: number[];
};

/**
 * Snapshot question as served to the client TAKING the quiz.
 * Correct answers are STRIPPED.
 */
export type QuizAttemptQuestion = {
  questionId: string;
  serialNumber: number;
  format: QuestionFormat;
  level: QuestionLevel;
  part: number;
  hizb: number;
  quarter: number;
  surahNumber: number;
  surah: QuestionSurah;
  questionType: QuestionType;
  text: LocalizedText;
  /** Already in shuffled display order — same indices the user sees. */
  options?: LocalizedText[];
};

export type QuizAttemptAnswer =
  | { format: "yes_no"; boolean: boolean }
  | { format: "single_choice"; selectedShuffledIndex: number }
  | { format: "multi_choice"; selectedShuffledIndices: number[] };

export type QuizAttempt = {
  id: string;
  status: "in_progress";
  filters: QuizFilters;
  questions: QuizAttemptQuestion[];
  answers: Record<string, QuizAttemptAnswer>;
  createdAt: string;
  updatedAt: string;
};

/**
 * Question with correctness — only returned for submitted attempts.
 * Indices are in SHUFFLED order so the client can render the same option
 * positions the user originally saw.
 */
export type QuizAttemptQuestionWithAnswer = QuizAttemptQuestion & {
  correctAnswerIndex?: number;
  correctAnswerIndices?: number[];
  correctBoolean?: boolean;
};

export type QuizAttemptResultPerQuestion = {
  questionId: string;
  isCorrect: boolean;
  isUnanswered: boolean;
};

export type QuizAttemptResult = {
  score: number;
  totalQuestions: number;
  percentage: number;
  perQuestion: QuizAttemptResultPerQuestion[];
};

export type SubmittedQuizAttempt = {
  id: string;
  status: "submitted";
  filters: QuizFilters;
  questions: QuizAttemptQuestionWithAnswer[];
  answers: Record<string, QuizAttemptAnswer>;
  result: QuizAttemptResult;
  user?: { id: string; name: string; email: string; country?: string | null };
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type QuizAttemptSummary = {
  id: string;
  status: QuizAttemptStatus;
  filters: QuizFilters;
  totalQuestions: number;
  score?: number;
  percentage?: number;
  user?: { id: string; name: string; email: string; country?: string | null };
  submittedAt?: string;
  createdAt: string;
};

// ─── Requests ───────────────────────────────────────────────────────────

export type StartQuizAttemptRequest = { filters: QuizFilters };

export type SaveQuizAnswersRequest = {
  answers: Record<string, QuizAttemptAnswer>;
};

export type SubmitWithRegistrationRequest = SaveQuizAnswersRequest & {
  name: string;
  phone?: string;
  email: string;
  password: string;
};

export type SubmitWithLoginRequest = SaveQuizAnswersRequest & {
  identifier: string;
  password: string;
};

export type PreviewQuestionCountRequest = QuizFilters;

// ─── Responses ──────────────────────────────────────────────────────────

export type PreviewQuestionCountResponse = { count: number };

export type StartQuizAttemptResponse = {
  attempt: QuizAttempt;
  partial: boolean;
};

export type ResumeQuizAttemptResponse = {
  attempt: QuizAttempt | null;
};

export type SubmitWithAuthResponse = {
  attempt: SubmittedQuizAttempt;
  auth: AuthPayload;
};

export type AdminQuizAttemptQuery = {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  userSearch?: string;
  dateFrom?: string;
  dateTo?: string;
  minPercentage?: number;
  maxPercentage?: number;
};

export type MyQuizAttemptQuery = {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
};
