import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel('User') private readonly userModel: Model<any>,
    @InjectModel('QuizAttempt') private readonly quizAttemptModel: Model<any>,
    @InjectModel('Question') private readonly questionModel: Model<any>,
    @InjectModel('AuditLog') private readonly auditLogModel: Model<any>,
    @InjectModel('PageView') private readonly pageViewModel: Model<any>,
    @InjectModel('Group') private readonly groupModel: Model<any>,
    @InjectModel('GroupMembership')
    private readonly membershipModel: Model<any>,
    @InjectModel('GroupOwnerApplication')
    private readonly applicationModel: Model<any>,
  ) {}

  private todayStart(): Date {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }

  private daysAgo(n: number): Date {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - n);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }

  async getOverview() {
    const today = this.todayStart();
    const weekAgo = this.daysAgo(7);

    const [userStats] = await this.userModel.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: { $sum: { $cond: ['$isActive', 1, 0] } },
          newToday: { $sum: { $cond: [{ $gte: ['$createdAt', today] }, 1, 0] } },
          newThisWeek: { $sum: { $cond: [{ $gte: ['$createdAt', weekAgo] }, 1, 0] } },
        },
      },
    ]);

    const [submissionStats] = await this.quizAttemptModel.aggregate([
      { $match: { status: 'submitted' } },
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

    const [questionStats] = await this.questionModel.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: null, total: { $sum: 1 } } },
    ]);

    // Daily logins — queried from the permanent audit log (LOGIN events), last 30 days.
    const dailyLogins = await this.auditLogModel.aggregate([
      { $match: { action: 'LOGIN', performedAt: { $gte: this.daysAgo(30) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$performedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]);

    // Daily website visits — last 30 days
    const dailyVisits = await this.pageViewModel.aggregate([
      { $match: { visitedAt: { $gte: this.daysAgo(30) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$visitedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]);

    // Top countries by visit count — last 30 days, only resolved countries
    const visitsByCountry = await this.pageViewModel.aggregate([
      { $match: { visitedAt: { $gte: this.daysAgo(30) }, country: { $nin: [null, ''] } } },
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      { $project: { _id: 0, country: '$_id', count: 1 } },
    ]);


    // Top countries by user count (for overview chart)
    const topCountries = await this.userModel.aggregate([
      { $match: { isDeleted: false, country: { $nin: [null, ''] } } },
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      { $project: { _id: 0, country: '$_id', count: 1 } },
    ]);

    const total = submissionStats?.total ?? 0;
    return {
      users: {
        total: userStats?.total ?? 0,
        active: userStats?.active ?? 0,
        newToday: userStats?.newToday ?? 0,
        newThisWeek: userStats?.newThisWeek ?? 0,
      },
      submissions: {
        total,
        today: submissionStats?.today ?? 0,
        thisWeek: submissionStats?.thisWeek ?? 0,
        avgPercentage: Math.round(submissionStats?.avgPercentage ?? 0),
        passRate: total > 0 ? Math.round(((submissionStats?.passing ?? 0) / total) * 100) : 0,
      },
      questions: { total: questionStats?.total ?? 0 },
      dailyLogins,
      dailyVisits,
      visitsByCountry,
      topCountries,
    };
  }

  async getSubmissionsAnalytics() {
    const thirtyDaysAgo = this.daysAgo(30);

    const daily = await this.quizAttemptModel.aggregate([
      { $match: { status: 'submitted', submittedAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } },
          count: { $sum: 1 },
          avgScore: { $avg: '$result.percentage' },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1, avgScore: { $round: ['$avgScore', 1] } } },
    ]);

    const scoreDistribution = await this.quizAttemptModel.aggregate([
      { $match: { status: 'submitted' } },
      {
        $bucket: {
          groupBy: '$result.percentage',
          boundaries: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 101],
          default: 'other',
          output: { count: { $sum: 1 } },
        },
      },
      { $match: { _id: { $ne: 'other' } } },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          range: {
            $switch: {
              branches: [
                { case: { $eq: ['$_id', 0] }, then: '0-10%' },
                { case: { $eq: ['$_id', 10] }, then: '10-20%' },
                { case: { $eq: ['$_id', 20] }, then: '20-30%' },
                { case: { $eq: ['$_id', 30] }, then: '30-40%' },
                { case: { $eq: ['$_id', 40] }, then: '40-50%' },
                { case: { $eq: ['$_id', 50] }, then: '50-60%' },
                { case: { $eq: ['$_id', 60] }, then: '60-70%' },
                { case: { $eq: ['$_id', 70] }, then: '70-80%' },
                { case: { $eq: ['$_id', 80] }, then: '80-90%' },
                { case: { $eq: ['$_id', 90] }, then: '90-100%' },
              ],
              default: 'other',
            },
          },
          count: 1,
        },
      },
    ]);

    const topUsers = await this.quizAttemptModel.aggregate([
      { $match: { status: 'submitted', userId: { $ne: null } } },
      { $group: { _id: '$userId', submissions: { $sum: 1 }, avgScore: { $avg: '$result.percentage' } } },
      { $sort: { submissions: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: false } },
      {
        $project: {
          _id: 0,
          name: '$user.name',
          email: '$user.email',
          country: '$user.country',
          submissions: 1,
          avgScore: { $round: ['$avgScore', 1] },
        },
      },
    ]);

    return { daily, scoreDistribution, topUsers };
  }

  async getUsersAnalytics() {
    const thirtyDaysAgo = this.daysAgo(30);

    const dailyRegistrations = await this.userModel.aggregate([
      { $match: { isDeleted: false, createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]);

    const countries = await this.userModel.aggregate([
      { $match: { isDeleted: false, country: { $nin: [null, ''] } } },
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 15 },
      { $project: { _id: 0, country: '$_id', count: 1 } },
    ]);

    const [authMethods] = await this.userModel.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          google: { $sum: { $cond: [{ $ne: ['$googleId', null] }, 1, 0] } },
          credentials: { $sum: { $cond: [{ $eq: ['$googleId', null] }, 1, 0] } },
        },
      },
    ]);

    // Daily auth method breakdown for the last 30 days — same audit log source
    // as "Login Activity (last 30 days)", but split by metadata.method.
    const authMethodsDaily = await this.auditLogModel.aggregate([
      { $match: { action: 'LOGIN', performedAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$performedAt' } },
            method: { $ifNull: ['$metadata.method', 'credentials'] },
          },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.date',
          credentials: {
            $sum: { $cond: [{ $eq: ['$_id.method', 'credentials'] }, '$count', 0] },
          },
          google: {
            $sum: { $cond: [{ $eq: ['$_id.method', 'google'] }, '$count', 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', credentials: 1, google: 1 } },
    ]);

    const [activeStats] = await this.userModel.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          active: { $sum: { $cond: ['$isActive', 1, 0] } },
          inactive: { $sum: { $cond: [{ $not: ['$isActive'] }, 1, 0] } },
        },
      },
    ]);

    const roleDistribution = await this.userModel.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$role', count: { $sum: 1 } } },
      { $lookup: { from: 'roles', localField: '_id', foreignField: '_id', as: 'role' } },
      { $unwind: { path: '$role', preserveNullAndEmptyArrays: false } },
      { $project: { _id: 0, role: '$role.name', count: 1 } },
      { $sort: { count: -1 } },
    ]);

    return {
      dailyRegistrations,
      countries,
      authMethods: { google: authMethods?.google ?? 0, credentials: authMethods?.credentials ?? 0 },
      authMethodsDaily,
      activeVsInactive: { active: activeStats?.active ?? 0, inactive: activeStats?.inactive ?? 0 },
      roleDistribution,
    };
  }

  async getQuestionsAnalytics() {
    const base = { $match: { isDeleted: false } };

    const byLevel = await this.questionModel.aggregate([
      base,
      { $group: { _id: '$level', count: { $sum: 1 } } },
      { $project: { _id: 0, level: '$_id', count: 1 } },
      { $sort: { count: -1 } },
    ]);

    const byFormat = await this.questionModel.aggregate([
      base,
      { $group: { _id: '$format', count: { $sum: 1 } } },
      { $project: { _id: 0, format: '$_id', count: 1 } },
      { $sort: { count: -1 } },
    ]);

    const byQuestionType = await this.questionModel.aggregate([
      base,
      { $group: { _id: '$questionType', count: { $sum: 1 } } },
      { $lookup: { from: 'questiontypes', localField: '_id', foreignField: '_id', as: 'type' } },
      { $unwind: { path: '$type', preserveNullAndEmptyArrays: false } },
      { $project: { _id: 0, name: '$type.name.ar', count: 1 } },
      { $sort: { count: -1 } },
    ]);

    const byPart = await this.questionModel.aggregate([
      { $match: { isDeleted: false, part: { $ne: null } } },
      { $group: { _id: '$part', count: { $sum: 1 } } },
      { $project: { _id: 0, part: '$_id', count: 1 } },
      { $sort: { part: 1 } },
    ]);

    const bySurah = await this.questionModel.aggregate([
      base,
      { $group: { _id: '$surahNumber', count: { $sum: 1 } } },
      { $project: { _id: 0, surahNumber: '$_id', count: 1 } },
      { $sort: { surahNumber: 1 } },
    ]);

    // Top users by number of questions created (excludes seeder-system)
    const topCreators = await this.questionModel.aggregate([
      { $match: { isDeleted: false, createdBy: { $nin: ['seeder-system', null, ''] } } },
      { $group: { _id: '$createdBy', questions: { $sum: 1 } } },
      { $sort: { questions: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          let: { userId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: [{ $toString: '$_id' }, '$$userId'] } } },
          ],
          as: 'user',
        },
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          name: { $ifNull: ['$user.name', '$_id'] },
          email: { $ifNull: ['$user.email', null] },
          country: { $ifNull: ['$user.country', null] },
          questions: 1,
        },
      },
    ]);

    // Daily new questions — last 90 days, excluding bulk seeder imports
    const dailyQuestions = await this.questionModel.aggregate([
      { $match: { isDeleted: false, createdAt: { $gte: this.daysAgo(90) }, createdBy: { $ne: 'seeder-system' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]);

    return { byLevel, byFormat, byQuestionType, byPart, bySurah, topCreators, dailyQuestions };
  }

  async getGroupsAnalytics() {
    const since = this.daysAgo(30);

    const [totalGroups, activeMemberships, pendingRequests, owners] =
      await Promise.all([
        this.groupModel.countDocuments({ isDeleted: false }),
        this.membershipModel.countDocuments({
          membershipStatus: 'active',
          isDeleted: false,
        }),
        this.membershipModel.countDocuments({
          membershipStatus: 'pending',
          isDeleted: false,
        }),
        this.groupModel.distinct('owner', { isDeleted: false }),
      ]);

    const avgMembersPerGroup =
      totalGroups > 0
        ? Math.round((activeMemberships / totalGroups) * 100) / 100
        : 0;

    // Groups created per day (last 30 days).
    const dailyGroups = await this.groupModel.aggregate([
      { $match: { isDeleted: false, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]);

    // Active-member count per group, reused for top groups + distribution.
    const memberCountsPipeline = [
      { $match: { isDeleted: false } },
      {
        $lookup: {
          from: 'group_memberships',
          let: { gid: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$group', '$$gid'] },
                membershipStatus: 'active',
                isDeleted: false,
              },
            },
          ],
          as: 'm',
        },
      },
    ];

    const topGroups = await this.groupModel.aggregate([
      ...memberCountsPipeline,
      {
        $lookup: {
          from: 'users',
          localField: 'owner',
          foreignField: '_id',
          as: 'o',
        },
      },
      { $unwind: { path: '$o', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          name: 1,
          owner: { $ifNull: ['$o.name', ''] },
          members: { $size: '$m' },
        },
      },
      { $sort: { members: -1, name: 1 } },
      { $limit: 10 },
    ]);

    const distRaw = await this.groupModel.aggregate([
      ...memberCountsPipeline,
      { $project: { c: { $size: '$m' } } },
      {
        $bucket: {
          groupBy: '$c',
          boundaries: [0, 1, 6, 11, 21],
          default: '21+',
          output: { count: { $sum: 1 } },
        },
      },
    ]);
    const distLabels: Record<string, string> = {
      '0': '0',
      '1': '1-5',
      '6': '6-10',
      '11': '11-20',
      '21+': '21+',
    };
    const distMap = new Map<string, number>(
      distRaw.map((b: any) => [String(b._id), b.count as number]),
    );
    const membersDistribution = ['0', '1', '6', '11', '21+'].map((key) => ({
      range: distLabels[key]!,
      count: distMap.get(key) ?? 0,
    }));

    const appsRaw = await this.applicationModel.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$applicationStatus', count: { $sum: 1 } } },
    ]);
    const appsMap = new Map<string, number>(
      appsRaw.map((a: any) => [String(a._id), a.count as number]),
    );
    const applications = {
      pending: appsMap.get('pending') ?? 0,
      approved: appsMap.get('approved') ?? 0,
      rejected: appsMap.get('rejected') ?? 0,
    };

    return {
      totals: {
        totalGroups,
        activeMemberships,
        pendingRequests,
        owners: owners.length,
        avgMembersPerGroup,
      },
      dailyGroups,
      membershipStatus: { active: activeMemberships, pending: pendingRequests },
      topGroups,
      membersDistribution,
      applications,
    };
  }
}
