import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { PaginatedResponseDto, RequestContextService } from '@/common';
import { ErrorCode } from '@/common/constants/error-codes.constant';
import { GroupSubmissionsQueryDto } from './dto/group-submissions-query.dto';
import { GroupsRepository } from './groups.repository';

export interface IGroupOverview {
  groupCount: number;
  memberCount: number;
  submissions: {
    total: number;
    today: number;
    thisWeek: number;
    avgPercentage: number;
    passing: number;
  };
  dailySubmissions: Array<{ date: string; count: number }>;
  /** Per-group daily submission series (last 30 days), for the multi-line chart. */
  groups: Array<{
    id: string;
    name: string;
    daily: Array<{ date: string; count: number }>;
  }>;
}

export interface IGroupSubmissionSummary {
  id: string;
  user: { id: string; name: string; email: string; country: string | null } | undefined;
  groups: string[];
  totalQuestions: number;
  score?: number;
  percentage?: number;
  submittedAt?: Date;
}

export interface IGroupMemberInsights {
  user: { id: string; name: string; email: string; country: string | null } | null;
  joinedAt: Date | null;
  totalSubmissions: number;
  avgPercentage: number;
  bestPercentage: number;
  lastSubmittedAt: Date | null;
  recent: Array<{
    id: string;
    totalQuestions: number;
    score?: number;
    percentage?: number;
    submittedAt?: Date;
  }>;
}

export interface IJoinedGroupStats {
  group: {
    id: string;
    name: string;
    ownerName: string;
    memberCount: number;
    totalSubmissions: number;
    avgPercentage: number;
  };
  me: {
    submissions: number;
    avgPercentage: number;
    bestPercentage: number;
    rank: number | null;
    rankOutOf: number;
  };
}

@Injectable()
export class GroupsDashboardService {
  constructor(
    private readonly groupsRepository: GroupsRepository,
    @InjectModel('QuizAttempt')
    private readonly quizAttemptModel: Model<any>,
  ) {}

  private currentUserId(): string {
    const userId = RequestContextService.getUserId();
    if (!userId) {
      throw new ForbiddenException('errors.auth.missingUserContext');
    }
    return userId;
  }

  private daysAgo(n: number): Date {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - n);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }

  private todayStart(): Date {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }

  private async dailyCountsFor(
    memberIds: Types.ObjectId[],
    since: Date,
  ): Promise<Array<{ date: string; count: number }>> {
    if (memberIds.length === 0) return [];
    return this.quizAttemptModel.aggregate([
      {
        $match: {
          status: 'submitted',
          userId: { $in: memberIds },
          submittedAt: { $gte: since },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]);
  }

  async getOverview(): Promise<IGroupOverview> {
    const ownerId = this.currentUserId();
    const groups = await this.groupsRepository.ownedGroupsWithMemberIds(ownerId);

    const memberIdSet = new Map<string, Types.ObjectId>();
    for (const g of groups) {
      for (const m of g.memberIds) memberIdSet.set(String(m), m);
    }
    const allMemberIds = [...memberIdSet.values()];

    const empty: IGroupOverview = {
      groupCount: groups.length,
      memberCount: allMemberIds.length,
      submissions: { total: 0, today: 0, thisWeek: 0, avgPercentage: 0, passing: 0 },
      dailySubmissions: [],
      groups: [],
    };
    if (allMemberIds.length === 0) {
      return empty;
    }

    const today = this.todayStart();
    const weekAgo = this.daysAgo(7);
    const since = this.daysAgo(30);

    const [stats] = await this.quizAttemptModel.aggregate([
      { $match: { status: 'submitted', userId: { $in: allMemberIds } } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          today: { $sum: { $cond: [{ $gte: ['$submittedAt', today] }, 1, 0] } },
          thisWeek: { $sum: { $cond: [{ $gte: ['$submittedAt', weekAgo] }, 1, 0] } },
          avgPercentage: { $avg: '$result.percentage' },
          passing: { $sum: { $cond: [{ $gte: ['$result.percentage', 60] }, 1, 0] } },
        },
      },
    ]);

    const dailySubmissions = await this.dailyCountsFor(allMemberIds, since);

    const perGroup = await Promise.all(
      groups.map(async (g) => ({
        id: g.id,
        name: g.name,
        daily: await this.dailyCountsFor(g.memberIds, since),
      })),
    );

    return {
      groupCount: groups.length,
      memberCount: allMemberIds.length,
      submissions: {
        total: stats?.total ?? 0,
        today: stats?.today ?? 0,
        thisWeek: stats?.thisWeek ?? 0,
        avgPercentage: stats?.avgPercentage
          ? Math.round(stats.avgPercentage * 100) / 100
          : 0,
        passing: stats?.passing ?? 0,
      },
      dailySubmissions,
      groups: perGroup,
    };
  }

  async getSubmissions(query: GroupSubmissionsQueryDto) {
    const ownerId = this.currentUserId();
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;

    const groups = await this.groupsRepository.ownedGroupsWithMemberIds(ownerId);

    // Map each member to the names of the owner's groups they belong to.
    const groupNamesByUser = new Map<string, string[]>();
    for (const g of groups) {
      for (const m of g.memberIds) {
        const key = String(m);
        const list = groupNamesByUser.get(key) ?? [];
        list.push(g.name);
        groupNamesByUser.set(key, list);
      }
    }

    // Resolve the member set in scope (optionally narrowed to one group).
    let scopedGroups = groups;
    if (query.groupId) {
      scopedGroups = groups.filter((g) => g.id === query.groupId);
    }
    const memberIdSet = new Map<string, Types.ObjectId>();
    for (const g of scopedGroups) {
      for (const m of g.memberIds) memberIdSet.set(String(m), m);
    }
    const memberIds = [...memberIdSet.values()];

    if (memberIds.length === 0) {
      return PaginatedResponseDto.paginated<IGroupSubmissionSummary>(
        [],
        0,
        page,
        pageSize,
        'groups.dashboard.submissions.success',
      );
    }

    const match: Record<string, unknown> = {
      status: 'submitted',
      userId: { $in: memberIds },
    };

    if (query.dateFrom || query.dateTo) {
      const range: Record<string, Date> = {};
      if (query.dateFrom) range.$gte = new Date(query.dateFrom);
      if (query.dateTo) range.$lte = new Date(query.dateTo);
      match.submittedAt = range;
    }
    if (query.minPercentage !== undefined || query.maxPercentage !== undefined) {
      const perc: Record<string, number> = {};
      if (query.minPercentage !== undefined) perc.$gte = query.minPercentage;
      if (query.maxPercentage !== undefined) perc.$lte = query.maxPercentage;
      match['result.percentage'] = perc;
    }

    const basePipeline: PipelineStage[] = [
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

    if (query.search && query.search.trim().length > 0) {
      const safe = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      basePipeline.push({
        $match: {
          $or: [
            { '_user.name': { $regex: safe, $options: 'i' } },
            { '_user.email': { $regex: safe, $options: 'i' } },
          ],
        },
      });
    }

    const [items, totalAgg] = await Promise.all([
      this.quizAttemptModel
        .aggregate([
          ...basePipeline,
          { $sort: { submittedAt: -1 } },
          { $skip: skip },
          { $limit: pageSize },
        ])
        .exec(),
      this.quizAttemptModel.aggregate([...basePipeline, { $count: 'total' }]).exec(),
    ]);

    const total = (totalAgg[0]?.total as number | undefined) ?? 0;

    const data: IGroupSubmissionSummary[] = items.map((doc: any) => {
      const uid = doc._user ? String(doc._user._id) : '';
      return {
        id: String(doc._id),
        user: doc._user
          ? {
              id: uid,
              name: doc._user.name ?? '',
              email: doc._user.email ?? '',
              country: doc._user.country ?? null,
            }
          : undefined,
        groups: query.groupId
          ? scopedGroups.map((g) => g.name)
          : groupNamesByUser.get(uid) ?? [],
        totalQuestions: Array.isArray(doc.questions) ? doc.questions.length : 0,
        score: doc.result?.score,
        percentage: doc.result?.percentage,
        submittedAt: doc.submittedAt,
      };
    });

    return PaginatedResponseDto.paginated(
      data,
      total,
      page,
      pageSize,
      'groups.dashboard.submissions.success',
    );
  }

  /**
   * Stats visible to an *active member* of a group: group-wide totals plus the
   * caller's own performance and rank within the group.
   */
  async getJoinedGroupStats(groupId: string): Promise<IJoinedGroupStats> {
    const userId = this.currentUserId();

    const group = await this.groupsRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.notFound',
      });
    }
    const membership = await this.groupsRepository.findLiveMembership(
      groupId,
      userId,
    );
    if (!membership || membership.membershipStatus !== 'active') {
      throw new ForbiddenException({
        errorCode: ErrorCode.NOT_GROUP_OWNER,
        message: 'errors.groups.notOwner',
      });
    }

    const memberIds = await this.groupsRepository.activeMemberIds(groupId);

    // Per-member aggregates (used for group average + ranking).
    const perMember = await this.quizAttemptModel.aggregate([
      { $match: { status: 'submitted', userId: { $in: memberIds } } },
      {
        $group: {
          _id: '$userId',
          submissions: { $sum: 1 },
          avgPercentage: { $avg: '$result.percentage' },
          bestPercentage: { $max: '$result.percentage' },
        },
      },
    ]);

    const totalSubmissions = perMember.reduce(
      (acc: number, m: any) => acc + (m.submissions ?? 0),
      0,
    );
    const groupAvg =
      perMember.length > 0
        ? perMember.reduce(
            (acc: number, m: any) => acc + (m.avgPercentage ?? 0),
            0,
          ) / perMember.length
        : 0;

    const mine = perMember.find((m: any) => String(m._id) === userId);

    // Rank by average percentage (descending). Members with no submissions are unranked.
    const ranked = perMember
      .filter((m: any) => (m.submissions ?? 0) > 0)
      .sort((a: any, b: any) => (b.avgPercentage ?? 0) - (a.avgPercentage ?? 0));
    const rankIndex = ranked.findIndex((m: any) => String(m._id) === userId);

    const ownerDoc = await this.quizAttemptModel.db
      .collection('users')
      .findOne({ _id: new Types.ObjectId(String(group.owner)) });

    const memberCount = memberIds.length;

    return {
      group: {
        id: String(group._id),
        name: group.name,
        ownerName: (ownerDoc?.name as string) ?? '',
        memberCount,
        totalSubmissions,
        avgPercentage: Math.round(groupAvg * 100) / 100,
      },
      me: {
        submissions: mine?.submissions ?? 0,
        avgPercentage: mine?.avgPercentage
          ? Math.round(mine.avgPercentage * 100) / 100
          : 0,
        bestPercentage: mine?.bestPercentage ?? 0,
        rank: rankIndex >= 0 ? rankIndex + 1 : null,
        rankOutOf: ranked.length,
      },
    };
  }

  async getMemberInsights(
    groupId: string,
    userId: string,
  ): Promise<IGroupMemberInsights> {
    const ownerId = this.currentUserId();
    const group = await this.groupsRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.notFound',
      });
    }
    if (String(group.owner) !== ownerId) {
      throw new ForbiddenException({
        errorCode: ErrorCode.NOT_GROUP_OWNER,
        message: 'errors.groups.notOwner',
      });
    }
    const membership = await this.groupsRepository.findLiveMembership(
      groupId,
      userId,
    );
    if (!membership || membership.membershipStatus !== 'active') {
      throw new NotFoundException({
        errorCode: ErrorCode.MEMBERSHIP_NOT_FOUND,
        message: 'errors.groups.membershipNotFound',
      });
    }

    const memberObjectId = new Types.ObjectId(userId);

    const [stats] = await this.quizAttemptModel.aggregate([
      { $match: { status: 'submitted', userId: memberObjectId } },
      {
        $group: {
          _id: null,
          totalSubmissions: { $sum: 1 },
          avgPercentage: { $avg: '$result.percentage' },
          bestPercentage: { $max: '$result.percentage' },
          lastSubmittedAt: { $max: '$submittedAt' },
        },
      },
    ]);

    const recentDocs = await this.quizAttemptModel
      .find({ status: 'submitted', userId: memberObjectId })
      .sort({ submittedAt: -1 })
      .limit(5)
      .lean()
      .exec();

    const recent = recentDocs.map((doc: any) => ({
      id: String(doc._id),
      totalQuestions: Array.isArray(doc.questions) ? doc.questions.length : 0,
      score: doc.result?.score,
      percentage: doc.result?.percentage,
      submittedAt: doc.submittedAt,
    }));

    const userDoc = await this.quizAttemptModel.db
      .collection('users')
      .findOne({ _id: memberObjectId });

    return {
      user: userDoc
        ? {
            id: String(userDoc._id),
            name: (userDoc.name as string) ?? '',
            email: (userDoc.email as string) ?? '',
            country: (userDoc.country as string | null) ?? null,
          }
        : null,
      joinedAt: membership.createdAt ?? null,
      totalSubmissions: stats?.totalSubmissions ?? 0,
      avgPercentage: stats?.avgPercentage
        ? Math.round(stats.avgPercentage * 100) / 100
        : 0,
      bestPercentage: stats?.bestPercentage ?? 0,
      lastSubmittedAt: stats?.lastSubmittedAt ?? null,
      recent,
    };
  }
}
