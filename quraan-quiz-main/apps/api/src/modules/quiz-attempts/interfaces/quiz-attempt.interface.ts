import { IQuestionLocalizedText, QuestionFormat } from '@/modules/questions/interfaces/question.interface';

export type QuizAttemptStatus = 'in_progress' | 'submitted';

export type QuizQuestionLevel = 'easy' | 'medium' | 'hard';

export interface IQuizFilters {
  questionTypeIds?: string[];
  levels?: QuizQuestionLevel[];
  parts?: number[];
  hizbs?: number[];
  quarters?: number[];
  surahNumbers?: number[];
}

export interface IQuizAttemptQuestionTypeSnapshot {
  id: string;
  name: IQuestionLocalizedText;
}

export interface IQuizAttemptQuestionSurah {
  number: number;
  name: IQuestionLocalizedText;
}

/** Snapshot of a single question on the attempt — frozen at start time. */
export interface IQuizAttemptQuestion {
  questionId: string;
  serialNumber: number;
  format: QuestionFormat;
  level: QuizQuestionLevel;
  part: number;
  hizb: number;
  quarter: number;
  surahNumber: number;
  surah: IQuizAttemptQuestionSurah;
  questionType: IQuizAttemptQuestionTypeSnapshot;
  text: IQuizLocalizedText;
  /** Already in shuffled display order (for choice formats). */
  options?: IQuizLocalizedText[];
  /** shuffledIndex → originalIndex. Same length as `options`. Stripped from public payloads. */
  optionPermutation?: number[];
  /** ORIGINAL-order index of correct answer (single_choice). Stripped from in-progress payloads. */
  correctAnswerIndex?: number;
  /** ORIGINAL-order indices of correct answers (multi_choice). Stripped from in-progress payloads. */
  correctAnswerIndices?: number[];
  /** Yes/No correctness. Stripped from in-progress payloads. */
  correctBoolean?: boolean;
}

export type IQuizLocalizedText = IQuestionLocalizedText;

export type IQuizAttemptAnswer =
  | { format: 'yes_no'; boolean: boolean }
  | { format: 'single_choice'; selectedShuffledIndex: number }
  | { format: 'multi_choice'; selectedShuffledIndices: number[] };

export interface IQuizAttemptResultPerQuestion {
  questionId: string;
  isCorrect: boolean;
  isUnanswered: boolean;
}

export interface IQuizAttemptResult {
  score: number;
  totalQuestions: number;
  percentage: number;
  perQuestion: IQuizAttemptResultPerQuestion[];
}

/**
 * In-progress attempt as exposed to the public client.
 * Correct answers and option permutation are STRIPPED.
 */
export interface IQuizAttemptForTaking {
  id: string;
  status: 'in_progress';
  filters: IQuizFilters;
  questions: Array<Omit<IQuizAttemptQuestion, 'optionPermutation' | 'correctAnswerIndex' | 'correctAnswerIndices' | 'correctBoolean'>>;
  answers: Record<string, IQuizAttemptAnswer>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Submitted attempt — the review payload.
 * Per-question correctness is included; option indices are mapped to SHUFFLED order
 * so the client can render the same option positions the user saw.
 */
export interface IQuizAttemptSubmittedQuestion
  extends Omit<IQuizAttemptQuestion, 'optionPermutation' | 'correctAnswerIndex' | 'correctAnswerIndices'> {
  /** correctAnswerIndex remapped from ORIGINAL → SHUFFLED order. */
  correctAnswerIndex?: number;
  /** correctAnswerIndices remapped from ORIGINAL → SHUFFLED order. */
  correctAnswerIndices?: number[];
}

export interface IQuizAttemptSubmitted {
  id: string;
  status: 'submitted';
  filters: IQuizFilters;
  questions: IQuizAttemptSubmittedQuestion[];
  answers: Record<string, IQuizAttemptAnswer>;
  result: IQuizAttemptResult;
  user?: { id: string; name: string; email: string; country?: string | null };
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Lightweight summary used in the My Quizzes list and the admin Submissions list.
 */
export interface IQuizAttemptSummary {
  id: string;
  status: QuizAttemptStatus;
  filters: IQuizFilters;
  totalQuestions: number;
  score?: number;
  percentage?: number;
  user?: { id: string; name: string; email: string; country?: string | null };
  submittedAt?: Date;
  createdAt: Date;
}
