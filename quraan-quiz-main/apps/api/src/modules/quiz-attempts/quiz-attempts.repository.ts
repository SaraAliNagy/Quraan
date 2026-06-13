import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { Question, QuestionDocument } from '@/modules/questions/schemas/question.schema';
import { QuizAttempt, QuizAttemptDocument } from './schemas/quiz-attempt.schema';
import {
  IQuizAttemptAnswer,
  IQuizAttemptResult,
  IQuizFilters,
  QuizAttemptStatus,
} from './interfaces/quiz-attempt.interface';
import { AdminQuizAttemptQueryDto, MyQuizAttemptQueryDto } from './dto/quiz-attempt-query.dto';

interface AttemptListResult<T> {
  items: T[];
  total: number;
}

@Injectable()
export class QuizAttemptsRepository {
  constructor(
    @InjectModel(QuizAttempt.name)
    private readonly attemptModel: Model<QuizAttemptDocument>,
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
  ) {}

  // ─── Question sampling ───────────────────────────────────────────────

  /**
   * Build a Mongo filter from QuizFilters. Uses $in per dimension so multiple
   * values within a dimension are unioned, while different dimensions are AND'd.
   */
  buildQuestionFilter(filters: IQuizFilters): Record<string, unknown> {
    const out: Record<string, unknown> = { isDeleted: false };

    if (filters.questionTypeIds && filters.questionTypeIds.length > 0) {
      out.questionType = {
        $in: filters.questionTypeIds.map((id) => new Types.ObjectId(id)),
      };
    }
    if (filters.levels && filters.levels.length > 0) {
      out.level = { $in: filters.levels };
    }
    if (filters.parts && filters.parts.length > 0) {
      out.part = { $in: filters.parts };
    }
    if (filters.hizbs && filters.hizbs.length > 0) {
      out.hizb = { $in: filters.hizbs };
    }
    if (filters.quarters && filters.quarters.length > 0) {
      out.quarter = { $in: filters.quarters };
    }
    if (filters.surahNumbers && filters.surahNumbers.length > 0) {
      out.surahNumber = { $in: filters.surahNumbers };
    }

    return out;
  }

  async countMatchingQuestions(filters: IQuizFilters): Promise<number> {
    return this.questionModel.countDocuments(this.buildQuestionFilter(filters)).exec();
  }

  /**
   * Pick `count` random questions matching the filter using $sample, with the
   * question type populated in the same aggregation (avoids a follow-up populate).
   */
  async pickRandomQuestions(
    filters: IQuizFilters,
    count: number,
  ): Promise<Record<string, unknown>[]> {
    if (count <= 0) {
      return [];
    }

    return this.questionModel
      .aggregate([
        { $match: this.buildQuestionFilter(filters) },
        { $sample: { size: count } },
        {
          $lookup: {
            from: 'questiontypes',
            localField: 'questionType',
            foreignField: '_id',
            as: 'questionTypeDoc',
          },
        },
        { $unwind: { path: '$questionTypeDoc', preserveNullAndEmptyArrays: true } },
      ])
      .exec();
  }

  // ─── Attempt CRUD ────────────────────────────────────────────────────

  async create(input: Partial<QuizAttempt>): Promise<QuizAttemptDocument> {
    return this.attemptModel.create({ ...input });
  }

  async findById(id: string): Promise<QuizAttemptDocument | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return this.attemptModel.findById(id).exec();
  }

  async findInProgressForUser(userId: string): Promise<QuizAttemptDocument | null> {
    if (!Types.ObjectId.isValid(userId)) {
      return null;
    }
    const filter: Record<string, unknown> = {
      status: 'in_progress',
      userId: new Types.ObjectId(userId),
    };
    return this.attemptModel.findOne(filter).sort({ createdAt: -1 }).exec();
  }

  async findInProgressForAnonymous(
    sessionId: string,
  ): Promise<QuizAttemptDocument | null> {
    const filter: Record<string, unknown> = {
      status: 'in_progress',
      anonymousSessionId: sessionId,
    };
    return this.attemptModel.findOne(filter).sort({ createdAt: -1 }).exec();
  }

  async saveAnswers(
    attemptId: string,
    answersToSet: Record<string, IQuizAttemptAnswer>,
    inProgressUntil: Date,
  ): Promise<QuizAttemptDocument | null> {
    const setOps: Record<string, unknown> = { inProgressUntil };
    for (const [questionId, answer] of Object.entries(answersToSet)) {
      setOps[`answers.${questionId}`] = answer;
    }
    return this.attemptModel
      .findOneAndUpdate(
        { _id: attemptId, status: 'in_progress' },
        { $set: setOps },
        { new: true },
      )
      .exec();
  }

  async markSubmitted(
    attemptId: string,
    payload: {
      result: IQuizAttemptResult;
      userId?: string;
      submittedAt: Date;
    },
  ): Promise<QuizAttemptDocument | null> {
    const setOps: Record<string, unknown> = {
      status: 'submitted',
      result: payload.result,
      submittedAt: payload.submittedAt,
    };
    if (payload.userId) {
      setOps.userId = new Types.ObjectId(payload.userId);
    }

    // Keep anonymousSessionId alive when there is no userId so the user can
    // claim the submitted attempt later via submitWithLogin/Registration.
    const unsetOps: Record<string, string> = { inProgressUntil: '' };
    if (payload.userId) {
      unsetOps.anonymousSessionId = '';
    }

    return this.attemptModel
      .findOneAndUpdate(
        { _id: attemptId, status: 'in_progress' },
        { $set: setOps, $unset: unsetOps },
        { new: true },
      )
      .exec();
  }

  /**
   * Link an already-submitted anonymous attempt to an authenticated user.
   * Only succeeds when the attempt is submitted and has no userId yet.
   * Clears anonymousSessionId after linking.
   */
  async linkToUser(
    attemptId: string,
    userId: string,
  ): Promise<QuizAttemptDocument | null> {
    return this.attemptModel
      .findOneAndUpdate(
        { _id: attemptId, status: 'submitted', userId: { $exists: false } },
        {
          $set: { userId: new Types.ObjectId(userId) },
          $unset: { anonymousSessionId: '' },
        },
        { new: true },
      )
      .exec();
  }

  async deleteInProgress(attemptId: string): Promise<void> {
    if (!Types.ObjectId.isValid(attemptId)) {
      return;
    }
    await this.attemptModel
      .deleteOne({ _id: attemptId, status: 'in_progress' })
      .exec();
  }

  // ─── Listings ────────────────────────────────────────────────────────

  async findMine(
    userId: string,
    query: MyQuizAttemptQueryDto,
  ): Promise<AttemptListResult<QuizAttemptDocument>> {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const skip = (page - 1) * pageSize;
    const sortBy = query.sortBy || 'submittedAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const filter: Record<string, unknown> = {
      status: 'submitted',
      userId: new Types.ObjectId(userId),
    };

    const [docs, total] = await Promise.all([
      this.attemptModel
        .find(filter)
        .sort({ [sortBy]: sortDirection })
        .skip(skip)
        .limit(pageSize)
        .exec(),
      this.attemptModel.countDocuments(filter).exec(),
    ]);

    return { items: docs, total };
  }

  async findForAdmin(
    query: AdminQuizAttemptQueryDto,
  ): Promise<AttemptListResult<QuizAttemptDocument & { _user?: Record<string, unknown> }>> {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;
    const sortBy = query.sortBy || 'submittedAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const match: Record<string, unknown> = { status: 'submitted' };

    if (query.dateFrom || query.dateTo) {
      const range: Record<string, Date> = {};
      if (query.dateFrom) range.$gte = new Date(query.dateFrom);
      if (query.dateTo) range.$lte = new Date(query.dateTo);
      match.submittedAt = range;
    }

    if (query.minPercentage !== undefined || query.maxPercentage !== undefined) {
      const percRange: Record<string, number> = {};
      if (query.minPercentage !== undefined) percRange.$gte = query.minPercentage;
      if (query.maxPercentage !== undefined) percRange.$lte = query.maxPercentage;
      match['result.percentage'] = percRange;
    }

    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: '_user',
        },
      },
      { $unwind: { path: '$_user', preserveNullAndEmptyArrays: true } },
    ];

    if (query.userSearch && query.userSearch.trim().length > 0) {
      const safe = query.userSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      pipeline.push({
        $match: {
          $or: [
            { '_user.name': { $regex: safe, $options: 'i' } },
            { '_user.phone': { $regex: safe, $options: 'i' } },
          ],
        },
      });
    }

    const countPipeline: PipelineStage[] = [...pipeline, { $count: 'total' }];

    pipeline.push({ $sort: { [sortBy]: sortDirection } });
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: pageSize });

    const [items, totalAgg] = await Promise.all([
      this.attemptModel.aggregate(pipeline).exec(),
      this.attemptModel.aggregate(countPipeline).exec(),
    ]);

    const total = (totalAgg[0]?.total as number | undefined) ?? 0;

    return {
      items: items as Array<QuizAttemptDocument & { _user?: Record<string, unknown> }>,
      total,
    };
  }

  /**
   * Fetch a submitted attempt with the user populated, applying ownership rules
   * controlled by the caller (pass userId for "mine", or null for admin).
   */
  async findSubmittedById(
    attemptId: string,
    ownerId: string | null,
  ): Promise<(QuizAttemptDocument & { _user?: Record<string, unknown> }) | null> {
    if (!Types.ObjectId.isValid(attemptId)) {
      return null;
    }
    const match: Record<string, unknown> = {
      _id: new Types.ObjectId(attemptId),
      status: 'submitted',
    };
    if (ownerId) {
      match.userId = new Types.ObjectId(ownerId);
    }

    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: '_user',
        },
      },
      { $unwind: { path: '$_user', preserveNullAndEmptyArrays: true } },
      { $limit: 1 },
    ];
    const result = await this.attemptModel.aggregate(pipeline).exec();

    return (
      (result[0] as (QuizAttemptDocument & { _user?: Record<string, unknown> }) | undefined) ??
      null
    );
  }

  async statusOf(attemptId: string): Promise<QuizAttemptStatus | null> {
    if (!Types.ObjectId.isValid(attemptId)) {
      return null;
    }
    const doc = await this.attemptModel
      .findById(attemptId, { status: 1 })
      .lean()
      .exec();
    return (doc?.status as QuizAttemptStatus | undefined) ?? null;
  }
}
