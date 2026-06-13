import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { QUESTION_FORMATS, QuestionFormat } from '@/modules/questions/schemas/question.schema';

const localizedTextField = {
  ar: { type: String, required: true, trim: true },
  en: { type: String, required: true, trim: true },
};

export const QUIZ_ATTEMPT_STATUSES = ['in_progress', 'submitted'] as const;
export type QuizAttemptStatusValue = (typeof QUIZ_ATTEMPT_STATUSES)[number];

export const QUIZ_QUESTION_LEVELS = ['easy', 'medium', 'hard'] as const;
export type QuizQuestionLevelValue = (typeof QUIZ_QUESTION_LEVELS)[number];

@Schema({ _id: false })
class QuizFiltersSubdoc {
  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId }], default: undefined })
  questionTypeIds?: MongooseSchema.Types.ObjectId[];

  @Prop({ type: [String], enum: QUIZ_QUESTION_LEVELS, default: undefined })
  levels?: QuizQuestionLevelValue[];

  @Prop({ type: [Number], default: undefined })
  parts?: number[];

  @Prop({ type: [Number], default: undefined })
  hizbs?: number[];

  @Prop({ type: [Number], default: undefined })
  quarters?: number[];

  @Prop({ type: [Number], default: undefined })
  surahNumbers?: number[];
}

@Schema({ _id: false })
class QuizAttemptQuestionTypeSnapshot {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  id!: MongooseSchema.Types.ObjectId;

  @Prop({ type: localizedTextField, required: true })
  name!: { ar: string; en: string };
}

@Schema({ _id: false })
class QuizAttemptQuestion {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  questionId!: MongooseSchema.Types.ObjectId;

  @Prop({ type: Number, required: true })
  serialNumber!: number;

  @Prop({ type: String, enum: QUESTION_FORMATS, required: true })
  format!: QuestionFormat;

  @Prop({ type: String, enum: QUIZ_QUESTION_LEVELS, required: true })
  level!: QuizQuestionLevelValue;

  @Prop({ type: Number, required: true })
  part!: number;

  @Prop({ type: Number, required: true })
  hizb!: number;

  @Prop({ type: Number, required: true })
  quarter!: number;

  @Prop({ type: Number, required: true })
  surahNumber!: number;

  @Prop({ type: QuizAttemptQuestionTypeSnapshot, required: true })
  questionType!: QuizAttemptQuestionTypeSnapshot;

  @Prop({ type: localizedTextField, required: true })
  text!: { ar: string; en: string };

  @Prop({ type: [localizedTextField], default: undefined })
  options?: Array<{ ar: string; en: string }>;

  /** shuffledIndex → originalIndex. Same length as `options`. */
  @Prop({ type: [Number], default: undefined })
  optionPermutation?: number[];

  @Prop({ type: Number, default: undefined })
  correctAnswerIndex?: number;

  @Prop({ type: [Number], default: undefined })
  correctAnswerIndices?: number[];

  @Prop({ type: Boolean, default: undefined })
  correctBoolean?: boolean;
}

@Schema({ _id: false })
class QuizAttemptResultPerQuestion {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  questionId!: MongooseSchema.Types.ObjectId;

  @Prop({ type: Boolean, required: true })
  isCorrect!: boolean;

  @Prop({ type: Boolean, required: true })
  isUnanswered!: boolean;
}

@Schema({ _id: false })
class QuizAttemptResult {
  @Prop({ type: Number, required: true })
  score!: number;

  @Prop({ type: Number, required: true })
  totalQuestions!: number;

  @Prop({ type: Number, required: true })
  percentage!: number;

  @Prop({ type: [QuizAttemptResultPerQuestion], required: true })
  perQuestion!: QuizAttemptResultPerQuestion[];
}

/**
 * QuizAttempt
 *
 * Single collection that represents both an in-progress quiz and a submitted one.
 * Status drives access patterns:
 *   - in_progress:
 *       owned by either userId (logged-in) or anonymousSessionId (signed cookie).
 *       inProgressUntil is set; TTL index purges abandoned attempts after 7 days.
 *   - submitted:
 *       always has userId (anonymous attempts are reassigned at submit time).
 *       inProgressUntil is unset so the doc is permanent.
 *
 * SNAPSHOT MODEL
 * Each entry in `questions` is a frozen copy of the source question at start time,
 * so subsequent edits/deletes on the source don't affect grading or review.
 *
 * SHUFFLED OPTIONS
 * For single_choice / multi_choice formats, options are stored already in the
 * order shown to the user. `optionPermutation[shuffledIdx] = originalIdx` lets
 * us map back to the original correctness vector at grade time.
 */
@Schema({
  collection: 'quiz_attempts',
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class QuizAttempt {
  @Prop({
    type: String,
    enum: QUIZ_ATTEMPT_STATUSES,
    required: true,
    default: 'in_progress',
    index: true,
  })
  status!: QuizAttemptStatusValue;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: false,
    index: true,
  })
  userId?: MongooseSchema.Types.ObjectId;

  /** 32-byte hex token authenticating the anonymous owner via signed cookie. */
  @Prop({ type: String, required: false, index: true, sparse: true })
  anonymousSessionId?: string;

  @Prop({ type: QuizFiltersSubdoc, required: true, default: () => ({}) })
  filters!: QuizFiltersSubdoc;

  @Prop({ type: [QuizAttemptQuestion], required: true, default: [] })
  questions!: QuizAttemptQuestion[];

  /**
   * Per-question answers keyed by question id (string form).
   * Mongoose Map persists as a sub-document with arbitrary keys.
   */
  @Prop({
    type: MongooseSchema.Types.Map,
    of: MongooseSchema.Types.Mixed,
    default: () => new Map(),
  })
  answers!: Map<string, Record<string, unknown>>;

  @Prop({ type: QuizAttemptResult, required: false })
  result?: QuizAttemptResult;

  /**
   * TTL field. While set, MongoDB auto-purges the doc after this date.
   * Refreshed on each save, removed on submit.
   */
  @Prop({ type: Date, required: false, index: true })
  inProgressUntil?: Date;

  @Prop({ type: Date, required: false })
  submittedAt?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export type QuizAttemptDocument = QuizAttempt & Document;
export const QuizAttemptSchema = SchemaFactory.createForClass(QuizAttempt);

// Compound indexes — purpose-driven for the access patterns we run.
QuizAttemptSchema.index({ status: 1, userId: 1, createdAt: -1 }); // My Quizzes & admin user filter
QuizAttemptSchema.index({ status: 1, createdAt: -1 });            // admin default sort
QuizAttemptSchema.index({ status: 1, 'result.percentage': 1 });   // admin score-range filter

// TTL index — only docs that still carry `inProgressUntil` are purged.
QuizAttemptSchema.index({ inProgressUntil: 1 }, { expireAfterSeconds: 0 });
