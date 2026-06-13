import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomBytes, randomInt } from 'crypto';
import { Types } from 'mongoose';
import { getSurahByNumber } from '@workspace/quran';
import { ErrorCode } from '@/common';
import { AuthService } from '@/modules/auth/auth.service';
import { TokenResponse } from '@/modules/auth/interfaces/auth.interface';
import { SettingsService } from '@/modules/settings';
import { QuestionFormat } from '@/modules/questions/schemas/question.schema';
import { QuizAttemptsRepository } from './quiz-attempts.repository';
import {
  IQuizAttemptAnswer,
  IQuizAttemptForTaking,
  IQuizAttemptQuestion,
  IQuizAttemptResult,
  IQuizAttemptResultPerQuestion,
  IQuizAttemptSubmitted,
  IQuizAttemptSubmittedQuestion,
  IQuizAttemptSummary,
  IQuizFilters,
} from './interfaces/quiz-attempt.interface';
import {
  QuizAttempt,
  QuizAttemptDocument,
  QuizAttemptStatusValue,
  QUIZ_QUESTION_LEVELS,
  QuizQuestionLevelValue,
} from './schemas/quiz-attempt.schema';
import { QuizFiltersDto } from './dto/quiz-filters.dto';
import { QuizAnswerDto } from './dto/save-quiz-answers.dto';
import { AdminQuizAttemptQueryDto, MyQuizAttemptQueryDto } from './dto/quiz-attempt-query.dto';

const ANONYMOUS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

interface AttemptOwnershipContext {
  userId?: string;
  anonymousSessionId?: string;
}

type StartContext = AttemptOwnershipContext;

export interface StartedAttempt {
  attempt: IQuizAttemptForTaking;
  /** Set when the attempt is anonymous — caller should set the cookie. */
  anonymousSessionId?: string;
  /** True when fewer questions matched than the configured count. */
  partial: boolean;
}

export interface SubmissionWithAuth {
  attempt: IQuizAttemptSubmitted;
  auth: TokenResponse;
}

@Injectable()
export class QuizAttemptsService {
  constructor(
    private readonly attemptsRepository: QuizAttemptsRepository,
    private readonly settingsService: SettingsService,
    private readonly authService: AuthService,
  ) {}

  // ─── Public flows ────────────────────────────────────────────────────

  async previewCount(rawFilters: QuizFiltersDto): Promise<number> {
    const settings = await this.settingsService.getGeneralSettings();
    const sanitized = this.applyAllowedFilters(rawFilters, settings.allowedFilters);
    console.log("sanitized filters: ", sanitized);
    
    return this.attemptsRepository.countMatchingQuestions(sanitized);
  }

  async start(rawFilters: QuizFiltersDto, ctx: StartContext): Promise<StartedAttempt> {
    const settings = await this.settingsService.getGeneralSettings();
    const filters = this.applyAllowedFilters(rawFilters, settings.allowedFilters);

    const matchCount = await this.attemptsRepository.countMatchingQuestions(filters);
    if (matchCount === 0) {
      throw new UnprocessableEntityException({
        errorCode: ErrorCode.VALIDATION_ERROR,
        message: 'errors.quiz.noQuestionsForFilters',
      });
    }

    const requestedCount = settings.quizQuestionsCount;
    const targetCount = Math.min(requestedCount, matchCount);

    const sampled = await this.attemptsRepository.pickRandomQuestions(filters, targetCount);
    const snapshots = sampled.map((doc) => this.buildSnapshot(doc));

    const isAnonymous = !ctx.userId;
    const anonymousSessionId = isAnonymous ? randomBytes(16).toString('hex') : undefined;

    const attempt = await this.attemptsRepository.create({
      status: 'in_progress' as QuizAttemptStatusValue,
      userId: ctx.userId
        ? (new Types.ObjectId(ctx.userId) as unknown as QuizAttempt['userId'])
        : undefined,
      anonymousSessionId,
      filters: filters as QuizAttempt['filters'],
      questions: snapshots as unknown as QuizAttempt['questions'],
      inProgressUntil: new Date(Date.now() + ANONYMOUS_TTL_MS),
    });

    return {
      attempt: this.toForTaking(attempt),
      anonymousSessionId,
      partial: matchCount < requestedCount,
    };
  }

  async getForTaking(
    attemptId: string,
    ctx: AttemptOwnershipContext,
  ): Promise<IQuizAttemptForTaking | IQuizAttemptSubmitted> {
    const doc = await this.attemptsRepository.findById(attemptId);
    if (!doc) {
      throw new NotFoundException('errors.quiz.attemptNotFound');
    }
    this.assertOwnership(doc, ctx);

    if (doc.status === 'submitted') {
      return this.toSubmitted(doc);
    }
    return this.toForTaking(doc);
  }

  async saveAnswers(
    attemptId: string,
    payload: Record<string, QuizAnswerDto>,
    ctx: AttemptOwnershipContext,
  ): Promise<IQuizAttemptForTaking> {
    const doc = await this.attemptsRepository.findById(attemptId);
    if (!doc) {
      throw new NotFoundException('errors.quiz.attemptNotFound');
    }
    if (doc.status !== 'in_progress') {
      throw new ConflictException('errors.quiz.attemptAlreadySubmitted');
    }
    this.assertOwnership(doc, ctx);

    const validated = this.validateAnswerPayload(doc, payload);
    const updated = await this.attemptsRepository.saveAnswers(
      attemptId,
      validated,
      new Date(Date.now() + ANONYMOUS_TTL_MS),
    );
    if (!updated) {
      throw new ConflictException('errors.quiz.attemptAlreadySubmitted');
    }
    return this.toForTaking(updated);
  }

  /** Logged-in submit. The caller must already own the attempt (userId match). */
  async submit(
    attemptId: string,
    finalAnswers: Record<string, QuizAnswerDto> | undefined,
    ctx: { userId: string },
  ): Promise<IQuizAttemptSubmitted> {
    const doc = await this.attemptsRepository.findById(attemptId);
    if (!doc) {
      throw new NotFoundException('errors.quiz.attemptNotFound');
    }
    if (doc.status !== 'in_progress') {
      throw new ConflictException('errors.quiz.attemptAlreadySubmitted');
    }
    if (!doc.userId || String(doc.userId) !== ctx.userId) {
      throw new ForbiddenException('errors.quiz.attemptNotOwned');
    }

    if (finalAnswers && Object.keys(finalAnswers).length > 0) {
      const validated = this.validateAnswerPayload(doc, finalAnswers);
      await this.attemptsRepository.saveAnswers(
        attemptId,
        validated,
        new Date(Date.now() + ANONYMOUS_TTL_MS),
      );
    }

    return this.gradeAndPersist(attemptId, ctx.userId);
  }

  /**
   * Submit an anonymous attempt without requiring login.
   * The result is saved, but not linked to any user account.
   * The client can later call submitWithLogin/submitWithRegistration to link it.
   */
  async submitAnonymous(
    attemptId: string,
    finalAnswers: Record<string, QuizAnswerDto> | undefined,
    anonymousSessionId: string | undefined,
  ): Promise<IQuizAttemptSubmitted> {
    const doc = await this.requireAnonymousInProgress(attemptId, anonymousSessionId);
    if (finalAnswers && Object.keys(finalAnswers).length > 0) {
      const validated = this.validateAnswerPayload(doc, finalAnswers);
      if (Object.keys(validated).length > 0) {
        await this.attemptsRepository.saveAnswers(
          attemptId,
          validated,
          new Date(Date.now() + ANONYMOUS_TTL_MS),
        );
      }
    }
    return this.gradeAndPersist(attemptId, undefined);
  }

  async submitWithRegistration(
    attemptId: string,
    payload: {
      name: string;
      phone?: string;
      email: string;
      password: string;
      answers?: Record<string, QuizAnswerDto>;
    },
    anonymousSessionId: string | undefined,
    meta: RequestMeta,
  ): Promise<SubmissionWithAuth> {
    const doc = await this.attemptsRepository.findById(attemptId);
    if (!doc) throw new NotFoundException('errors.quiz.attemptNotFound');
    this.assertAnonymousOwnership(doc, anonymousSessionId);

    const auth = await this.authService.register(
      { name: payload.name, phone: payload.phone, email: payload.email, password: payload.password },
      meta,
    );

    // Already submitted anonymously — just link to the new account.
    if (doc.status === 'submitted') {
      const updated = await this.attemptsRepository.linkToUser(attemptId, auth.user.id);
      if (!updated) throw new NotFoundException('errors.quiz.attemptNotFound');
      return { attempt: this.toSubmitted(updated), auth };
    }

    if (payload.answers && Object.keys(payload.answers).length > 0) {
      const validated = this.validateAnswerPayload(doc, payload.answers);
      await this.attemptsRepository.saveAnswers(
        attemptId,
        validated,
        new Date(Date.now() + ANONYMOUS_TTL_MS),
      );
    }
    const attempt = await this.gradeAndPersist(attemptId, auth.user.id);
    return { attempt, auth };
  }

  async submitWithLogin(
    attemptId: string,
    payload: {
      identifier: string;
      password: string;
      answers?: Record<string, QuizAnswerDto>;
    },
    anonymousSessionId: string | undefined,
    meta: RequestMeta,
  ): Promise<SubmissionWithAuth> {
    const doc = await this.attemptsRepository.findById(attemptId);
    if (!doc) throw new NotFoundException('errors.quiz.attemptNotFound');
    this.assertAnonymousOwnership(doc, anonymousSessionId);

    const auth = await this.authService.login(payload.identifier, payload.password, meta);

    // Already submitted anonymously — just link to the authenticated account.
    if (doc.status === 'submitted') {
      const updated = await this.attemptsRepository.linkToUser(attemptId, auth.user.id);
      if (!updated) throw new NotFoundException('errors.quiz.attemptNotFound');
      return { attempt: this.toSubmitted(updated), auth };
    }

    if (payload.answers && Object.keys(payload.answers).length > 0) {
      const validated = this.validateAnswerPayload(doc, payload.answers);
      await this.attemptsRepository.saveAnswers(
        attemptId,
        validated,
        new Date(Date.now() + ANONYMOUS_TTL_MS),
      );
    }
    const attempt = await this.gradeAndPersist(attemptId, auth.user.id);
    return { attempt, auth };
  }

  async abandon(attemptId: string, ctx: AttemptOwnershipContext): Promise<void> {
    const doc = await this.attemptsRepository.findById(attemptId);
    if (!doc) {
      return;
    }
    if (doc.status !== 'in_progress') {
      return;
    }
    this.assertOwnership(doc, ctx);
    await this.attemptsRepository.deleteInProgress(attemptId);
  }

  async findResume(
    ctx: AttemptOwnershipContext,
  ): Promise<IQuizAttemptForTaking | null> {
    let doc: QuizAttemptDocument | null = null;
    if (ctx.userId) {
      doc = await this.attemptsRepository.findInProgressForUser(ctx.userId);
    } else if (ctx.anonymousSessionId) {
      doc = await this.attemptsRepository.findInProgressForAnonymous(ctx.anonymousSessionId);
    }
    return doc ? this.toForTaking(doc) : null;
  }

  // ─── Listings ────────────────────────────────────────────────────────

  async listMine(
    userId: string,
    query: MyQuizAttemptQueryDto,
  ): Promise<{ items: IQuizAttemptSummary[]; total: number; page: number; pageSize: number }> {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const { items, total } = await this.attemptsRepository.findMine(userId, query);
    return {
      items: items.map((doc) => this.toSummary(doc)),
      total,
      page,
      pageSize,
    };
  }

  async listForAdmin(
    query: AdminQuizAttemptQueryDto,
  ): Promise<{ items: IQuizAttemptSummary[]; total: number; page: number; pageSize: number }> {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const { items, total } = await this.attemptsRepository.findForAdmin(query);
    return {
      items: items.map((doc) => this.toSummary(doc, doc._user)),
      total,
      page,
      pageSize,
    };
  }

  async getMineDetail(attemptId: string, userId: string): Promise<IQuizAttemptSubmitted> {
    const doc = await this.attemptsRepository.findSubmittedById(attemptId, userId);
    if (!doc) {
      throw new NotFoundException('errors.quiz.attemptNotFound');
    }
    return this.toSubmitted(doc, doc._user);
  }

  async getAdminDetail(attemptId: string): Promise<IQuizAttemptSubmitted> {
    const doc = await this.attemptsRepository.findSubmittedById(attemptId, null);
    if (!doc) {
      throw new NotFoundException('errors.quiz.attemptNotFound');
    }
    return this.toSubmitted(doc, doc._user);
  }

  // ─── Internals ───────────────────────────────────────────────────────

  private async requireAnonymousInProgress(
    attemptId: string,
    anonymousSessionId: string | undefined,
  ): Promise<QuizAttemptDocument> {
    const doc = await this.attemptsRepository.findById(attemptId);
    if (!doc) {
      throw new NotFoundException('errors.quiz.attemptNotFound');
    }
    if (doc.status !== 'in_progress') {
      throw new ConflictException('errors.quiz.attemptAlreadySubmitted');
    }
    if (!doc.anonymousSessionId) {
      throw new ForbiddenException('errors.quiz.attemptNotOwned');
    }
    if (!anonymousSessionId || doc.anonymousSessionId !== anonymousSessionId) {
      throw new ForbiddenException('errors.quiz.attemptNotOwned');
    }
    return doc;
  }

  /**
   * Verify the anonymous cookie session matches the attempt's stored session.
   * Works for both in-progress and already-submitted anonymous attempts so that
   * the user can claim a submitted attempt after the fact.
   */
  private assertAnonymousOwnership(
    doc: QuizAttemptDocument,
    anonymousSessionId: string | undefined,
  ): void {
    if (
      doc.anonymousSessionId &&
      anonymousSessionId &&
      doc.anonymousSessionId === anonymousSessionId
    ) {
      return;
    }
    throw new ForbiddenException('errors.quiz.attemptNotOwned');
  }

  private assertOwnership(
    doc: QuizAttemptDocument,
    ctx: AttemptOwnershipContext,
  ): void {
    if (ctx.userId && doc.userId && String(doc.userId) === ctx.userId) {
      return;
    }
    if (
      ctx.anonymousSessionId &&
      doc.anonymousSessionId &&
      doc.anonymousSessionId === ctx.anonymousSessionId
    ) {
      return;
    }
    throw new ForbiddenException('errors.quiz.attemptNotOwned');
  }

  private applyAllowedFilters(
    filters: QuizFiltersDto,
    allowed: { questionType: boolean; level: boolean; part: boolean; hizb: boolean; quarter: boolean; surah: boolean },
  ): IQuizFilters {
    console.log("filters: ", filters);
    console.log("allowed filters: ", allowed);
    
    return {
      questionTypeIds: allowed.questionType ? filters.questionTypeIds : undefined,
      levels: allowed.level ? (filters.levels as QuizQuestionLevelValue[] | undefined) : undefined,
      parts: allowed.part ? filters.parts : undefined,
      hizbs: allowed.hizb ? filters.hizbs : undefined,
      quarters: allowed.quarter ? filters.quarters : undefined,
      surahNumbers: allowed.surah ? filters.surahNumbers : undefined,
    };
  }

  /**
   * Build a snapshot for a single question doc returned by the random sample.
   * Shuffles options for choice formats and persists the permutation so the
   * service can map answers back to original indices at grade time.
   */
  private buildSnapshot(doc: Record<string, unknown>): Record<string, unknown> {
    const format = doc.format as QuestionFormat;
    const surahNumber = doc.surahNumber as number;
    const questionTypeDoc = (doc.questionTypeDoc ?? {}) as Record<string, unknown>;

    const base: Record<string, unknown> = {
      questionId: doc._id,
      serialNumber: doc.serialNumber,
      format,
      level: doc.level,
      part: doc.part,
      hizb: doc.hizb,
      quarter: doc.quarter,
      surahNumber,
      questionType: {
        id: questionTypeDoc._id ?? doc.questionType,
        name: (questionTypeDoc.name as { ar: string; en: string } | undefined) ?? {
          ar: '',
          en: '',
        },
      },
      text: doc.text,
    };

    // Surah snapshot is rebuilt at toForTaking/toSubmitted time from the schema's
    // surahNumber, so we don't store it on the attempt — keeps the doc smaller.

    if (format === 'yes_no') {
      base.correctBoolean = doc.correctBoolean;
      return base;
    }

    const originalOptions = (doc.options as Array<{ ar: string; en: string }> | undefined) ?? [];
    const permutation = this.shuffledPermutation(originalOptions.length);
    const shuffledOptions = permutation.map((origIdx) => originalOptions[origIdx]!);

    base.options = shuffledOptions;
    base.optionPermutation = permutation;

    if (format === 'single_choice') {
      base.correctAnswerIndex = doc.correctAnswerIndex;
    } else {
      base.correctAnswerIndices = doc.correctAnswerIndices;
    }
    return base;
  }

  private shuffledPermutation(size: number): number[] {
    const arr = Array.from({ length: size }, (_, i) => i);
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = randomInt(0, i + 1);
      [arr[i], arr[j]] = [arr[j]!, arr[i]!];
    }
    return arr;
  }

  /**
   * Validate per-format answer shape against the snapshot, then return the
   * cleaned answer map ready to persist. Throws BadRequestException for any
   * inconsistency.
   */
  private validateAnswerPayload(
    doc: QuizAttemptDocument,
    payload: Record<string, QuizAnswerDto>,
  ): Record<string, IQuizAttemptAnswer> {
    const out: Record<string, IQuizAttemptAnswer> = {};
    const questionMap = new Map<string, QuizAttempt['questions'][number]>();
    for (const q of doc.questions) {
      questionMap.set(String(q.questionId), q);
    }

    for (const [questionId, answer] of Object.entries(payload)) {
      const question = questionMap.get(questionId);
      if (!question) {
        throw new BadRequestException('errors.quiz.answerInvalidForFormat');
      }

      switch (question.format) {
        case 'yes_no': {
          if (typeof answer.boolean !== 'boolean') {
            throw new BadRequestException('errors.quiz.answerInvalidForFormat');
          }
          out[questionId] = { format: 'yes_no', boolean: answer.boolean };
          break;
        }
        case 'single_choice': {
          const idx = answer.selectedShuffledIndex;
          const optionsLen = question.options?.length ?? 0;
          if (typeof idx !== 'number' || idx < 0 || idx >= optionsLen) {
            throw new BadRequestException('errors.quiz.answerInvalidForFormat');
          }
          out[questionId] = { format: 'single_choice', selectedShuffledIndex: idx };
          break;
        }
        case 'multi_choice': {
          const indices = answer.selectedShuffledIndices ?? [];
          const optionsLen = question.options?.length ?? 0;
          if (
            !Array.isArray(indices) ||
            indices.some((i) => i < 0 || i >= optionsLen || !Number.isInteger(i))
          ) {
            throw new BadRequestException('errors.quiz.answerInvalidForFormat');
          }
          if (new Set(indices).size !== indices.length) {
            throw new BadRequestException('errors.quiz.answerInvalidForFormat');
          }
          out[questionId] = {
            format: 'multi_choice',
            selectedShuffledIndices: [...indices].sort((a, b) => a - b),
          };
          break;
        }
      }
    }

    return out;
  }

  /**
   * Compute the result vector by comparing each answer against the snapshot's
   * correctness fields. Then persist the submission and return the review payload.
   */
  private async gradeAndPersist(
    attemptId: string,
    userId: string | undefined,
  ): Promise<IQuizAttemptSubmitted> {
    const doc = await this.attemptsRepository.findById(attemptId);
    if (!doc) {
      throw new NotFoundException('errors.quiz.attemptNotFound');
    }
    if (doc.status !== 'in_progress') {
      throw new ConflictException('errors.quiz.attemptAlreadySubmitted');
    }

    const result = this.gradeAttempt(doc);

    const updated = await this.attemptsRepository.markSubmitted(attemptId, {
      result,
      userId,
      submittedAt: new Date(),
    });
    if (!updated) {
      throw new ConflictException('errors.quiz.attemptAlreadySubmitted');
    }

    return this.toSubmitted(updated);
  }

  private gradeAttempt(doc: QuizAttemptDocument): IQuizAttemptResult {
    const answers = doc.answers ?? new Map();
    const perQuestion: IQuizAttemptResultPerQuestion[] = [];
    let score = 0;

    for (const question of doc.questions) {
      const qid = String(question.questionId);
      const answer = answers.get(qid) as IQuizAttemptAnswer | Record<string, unknown> | undefined;
      const isUnanswered = !answer || !('format' in answer && (answer as IQuizAttemptAnswer).format);
      let isCorrect = false;

      if (!isUnanswered && answer) {
        const a = answer as IQuizAttemptAnswer;
        switch (question.format) {
          case 'yes_no':
            isCorrect =
              a.format === 'yes_no' &&
              typeof question.correctBoolean === 'boolean' &&
              a.boolean === question.correctBoolean;
            break;
          case 'single_choice': {
            if (a.format !== 'single_choice') break;
            const permutation = question.optionPermutation ?? [];
            const originalIdx = permutation[a.selectedShuffledIndex];
            isCorrect =
              typeof originalIdx === 'number' &&
              originalIdx === question.correctAnswerIndex;
            break;
          }
          case 'multi_choice': {
            if (a.format !== 'multi_choice') break;
            const permutation = question.optionPermutation ?? [];
            const originalIndices = a.selectedShuffledIndices
              .map((i) => permutation[i])
              .filter((v): v is number => typeof v === 'number');
            const correct = question.correctAnswerIndices ?? [];
            isCorrect =
              originalIndices.length === correct.length &&
              originalIndices.every((i) => correct.includes(i));
            break;
          }
        }
      }

      if (isCorrect) score += 1;
      perQuestion.push({
        questionId: qid,
        isCorrect,
        isUnanswered,
      });
    }

    const totalQuestions = doc.questions.length;
    const percentage =
      totalQuestions === 0 ? 0 : Math.round((score / totalQuestions) * 10000) / 100;

    return { score, totalQuestions, percentage, perQuestion };
  }

  // ─── DTO builders ────────────────────────────────────────────────────

  private toForTaking(doc: QuizAttemptDocument): IQuizAttemptForTaking {
    return {
      id: String(doc._id),
      status: 'in_progress',
      filters: this.toFiltersInterface(doc.filters),
      questions: doc.questions.map((q) => ({
        questionId: String(q.questionId),
        serialNumber: q.serialNumber,
        format: q.format,
        level: q.level,
        part: q.part,
        hizb: q.hizb,
        quarter: q.quarter,
        surahNumber: q.surahNumber,
        surah: this.surahFor(q.surahNumber),
        questionType: {
          id: String(q.questionType.id),
          name: q.questionType.name,
        },
        text: q.text,
        options: q.options ? q.options.map((o) => ({ ar: o.ar, en: o.en })) : undefined,
      })),
      answers: this.answersMapToObject(doc.answers),
      createdAt: doc.createdAt ?? new Date(),
      updatedAt: doc.updatedAt ?? new Date(),
    };
  }

  private toSubmitted(
    doc: QuizAttemptDocument,
    userDoc?: Record<string, unknown>,
  ): IQuizAttemptSubmitted {
    if (!doc.result) {
      throw new ConflictException('errors.quiz.attemptAlreadySubmitted');
    }

    const questions: IQuizAttemptSubmittedQuestion[] = doc.questions.map((q) => {
      const base = {
        questionId: String(q.questionId),
        serialNumber: q.serialNumber,
        format: q.format,
        level: q.level,
        part: q.part,
        hizb: q.hizb,
        quarter: q.quarter,
        surahNumber: q.surahNumber,
        surah: this.surahFor(q.surahNumber),
        questionType: {
          id: String(q.questionType.id),
          name: q.questionType.name,
        },
        text: q.text,
        options: q.options ? q.options.map((o) => ({ ar: o.ar, en: o.en })) : undefined,
        correctBoolean: q.correctBoolean,
      };

      if (q.format === 'yes_no') {
        return base;
      }

      // Map ORIGINAL-order correctness back to SHUFFLED positions for the UI.
      const permutation = q.optionPermutation ?? [];
      const shuffledIndexFromOriginal = (orig: number) =>
        permutation.findIndex((origIdx) => origIdx === orig);

      if (q.format === 'single_choice') {
        const shuffled =
          typeof q.correctAnswerIndex === 'number'
            ? shuffledIndexFromOriginal(q.correctAnswerIndex)
            : undefined;
        return {
          ...base,
          correctAnswerIndex: shuffled !== undefined && shuffled >= 0 ? shuffled : undefined,
        };
      }

      const indices = (q.correctAnswerIndices ?? [])
        .map(shuffledIndexFromOriginal)
        .filter((i) => i >= 0)
        .sort((a, b) => a - b);
      return {
        ...base,
        correctAnswerIndices: indices,
      };
    });

    const user = userDoc
      ? {
          id: String(userDoc._id),
          name: (userDoc.name as string | undefined) ?? '',
          email: (userDoc.email as string | undefined) ?? '',
          country: (userDoc.country as string | null | undefined) ?? null,
        }
      : undefined;

    return {
      id: String(doc._id),
      status: 'submitted',
      filters: this.toFiltersInterface(doc.filters),
      questions,
      answers: this.answersMapToObject(doc.answers),
      result: {
        score: doc.result.score,
        totalQuestions: doc.result.totalQuestions,
        percentage: doc.result.percentage,
        perQuestion: doc.result.perQuestion.map((p) => ({
          questionId: String(p.questionId),
          isCorrect: p.isCorrect,
          isUnanswered: p.isUnanswered,
        })),
      },
      user,
      submittedAt: doc.submittedAt ?? new Date(),
      createdAt: doc.createdAt ?? new Date(),
      updatedAt: doc.updatedAt ?? new Date(),
    };
  }

  private toSummary(
    doc: QuizAttemptDocument,
    userDoc?: Record<string, unknown>,
  ): IQuizAttemptSummary {
    const user = userDoc
      ? {
          id: String(userDoc._id),
          name: (userDoc.name as string | undefined) ?? '',
          email: (userDoc.email as string | undefined) ?? '',
          country: (userDoc.country as string | null | undefined) ?? null,
        }
      : undefined;

    return {
      id: String(doc._id),
      status: doc.status,
      filters: this.toFiltersInterface(doc.filters),
      totalQuestions: doc.questions.length,
      score: doc.result?.score,
      percentage: doc.result?.percentage,
      user,
      submittedAt: doc.submittedAt,
      createdAt: doc.createdAt ?? new Date(),
    };
  }

  private toFiltersInterface(filters: QuizAttempt['filters']): IQuizFilters {
    const ids = filters.questionTypeIds as unknown as Types.ObjectId[] | undefined;
    return {
      questionTypeIds: ids?.map((id) => String(id)),
      levels: filters.levels?.filter((l) => QUIZ_QUESTION_LEVELS.includes(l)) as
        | QuizQuestionLevelValue[]
        | undefined,
      parts: filters.parts,
      hizbs: filters.hizbs,
      quarters: filters.quarters,
      surahNumbers: filters.surahNumbers,
    };
  }

  private surahFor(surahNumber: number): IQuizAttemptQuestion['surah'] {
    const surah = getSurahByNumber(surahNumber);
    return {
      number: surahNumber,
      name: surah?.name ?? { ar: '', en: '' },
    };
  }

  private answersMapToObject(
    map:
      | Map<string, Record<string, unknown>>
      | Record<string, Record<string, unknown>>
      | undefined,
  ): Record<string, IQuizAttemptAnswer> {
    const out: Record<string, IQuizAttemptAnswer> = {};
    if (!map) return out;

    // Regular `find()` / `findById()` paths return Mongoose documents whose
    // Map fields are real Map instances. Aggregation paths (used by the
    // submitted-detail listings) return plain JS objects with no Map prototype.
    // Normalize both shapes into a single iteration.
    const entries: Iterable<[string, unknown]> =
      map instanceof Map ? map.entries() : Object.entries(map);

    for (const [key, value] of entries) {
      const v = value as IQuizAttemptAnswer & { format?: string };
      if (v && v.format) {
        out[key] = v as IQuizAttemptAnswer;
      }
    }
    return out;
  }
}
