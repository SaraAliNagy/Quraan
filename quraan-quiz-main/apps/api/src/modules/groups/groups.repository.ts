import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { GroupQueryDto } from './dto/group-query.dto';
import {
  IAdminGroup,
  IDiscoverableGroup,
  IGroup,
  IGroupMembership,
  IMyMembership,
} from './interfaces/group.interface';
import { Group, GroupDocument } from './schemas/group.schema';
import {
  GroupMembership,
  GroupMembershipDocument,
  GroupMembershipOrigin,
  GroupMembershipStatus,
} from './schemas/group-membership.schema';

interface CreateGroupInput {
  name: string;
  description?: string | null;
  ownerId: string;
  createdBy: string;
}

interface UpdateGroupInput {
  name?: string;
  description?: string | null;
}

@Injectable()
export class GroupsRepository {
  constructor(
    @InjectModel(Group.name)
    private readonly groupModel: Model<GroupDocument>,
    @InjectModel(GroupMembership.name)
    private readonly membershipModel: Model<GroupMembershipDocument>,
  ) {}

  // ── Groups ──────────────────────────────────────────────────────────

  async createGroup(input: CreateGroupInput): Promise<IGroup> {
    const payload: Record<string, unknown> = {
      name: input.name,
      description: input.description ?? null,
      owner: new Types.ObjectId(input.ownerId),
      createdBy: input.createdBy,
      modifiedBy: input.createdBy,
    };
    const doc = await this.groupModel.create(payload);
    return this.mapGroup(doc);
  }

  async findGroupById(id: string): Promise<GroupDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const filter: Record<string, unknown> = { _id: id, isDeleted: false };
    return this.groupModel.findOne(filter).exec();
  }

  async findOwnedGroups(
    ownerId: string,
    query: GroupQueryDto,
  ): Promise<{ groups: IGroup[]; total: number }> {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;

    const filter: Record<string, unknown> = {
      owner: new Types.ObjectId(ownerId),
      isDeleted: false,
    };
    if (query.search) {
      filter.name = { $regex: query.search, $options: 'i' };
    }

    const [docs, total] = await Promise.all([
      this.groupModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .exec(),
      this.groupModel.countDocuments(filter).exec(),
    ]);

    const groups = await Promise.all(
      docs.map(async (doc) => {
        const [memberCount, pendingCount] = await Promise.all([
          this.countMemberships(String(doc._id), 'active'),
          this.countMemberships(String(doc._id), 'pending'),
        ]);
        return { ...this.mapGroup(doc), memberCount, pendingCount };
      }),
    );

    return { groups, total };
  }

  /** Admin: every non-deleted group (any owner) with owner name + counts. */
  async findAllGroups(
    query: GroupQueryDto,
  ): Promise<{ groups: IAdminGroup[]; total: number }> {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;

    const match: Record<string, unknown> = { isDeleted: false };
    if (query.search) {
      match.name = { $regex: query.search, $options: 'i' };
    }

    const membershipLookup = (status: GroupMembershipStatus, as: string): PipelineStage => ({
      $lookup: {
        from: 'group_memberships',
        let: { gid: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ['$group', '$$gid'] },
              membershipStatus: status,
              isDeleted: false,
            },
          },
          { $count: 'c' },
        ],
        as,
      },
    });

    const basePipeline: PipelineStage[] = [
      { $match: match },
      {
        $lookup: {
          from: 'users',
          localField: 'owner',
          foreignField: '_id',
          as: '_owner',
        },
      },
      { $unwind: { path: '$_owner', preserveNullAndEmptyArrays: true } },
      membershipLookup('active', '_active'),
      membershipLookup('pending', '_pending'),
    ];

    const [rows, total] = await Promise.all([
      this.groupModel
        .aggregate([
          ...basePipeline,
          { $sort: { createdAt: -1 } },
          { $skip: skip },
          { $limit: pageSize },
        ])
        .exec(),
      this.groupModel.countDocuments(match).exec(),
    ]);

    const groups: IAdminGroup[] = rows.map((row) => ({
      id: String(row._id),
      name: row.name as string,
      description: (row.description as string | null) ?? null,
      owner: String(row.owner),
      ownerName: (row._owner?.name as string | undefined) ?? '',
      memberCount: (row._active?.[0]?.c as number | undefined) ?? 0,
      pendingCount: (row._pending?.[0]?.c as number | undefined) ?? 0,
      createdAt: row.createdAt as Date | undefined,
    }));

    return { groups, total };
  }

  async updateGroup(
    id: string,
    input: UpdateGroupInput,
    modifiedBy: string,
  ): Promise<IGroup | null> {
    const filter: Record<string, unknown> = { _id: id, isDeleted: false };
    const update: Record<string, unknown> = { modifiedBy, modifiedAt: new Date() };
    if (input.name !== undefined) update.name = input.name;
    if (input.description !== undefined) update.description = input.description;

    const doc = await this.groupModel
      .findOneAndUpdate(filter, update, { new: true })
      .exec();
    return doc ? this.mapGroup(doc) : null;
  }

  async softDeleteGroup(id: string, deletedBy: string): Promise<boolean> {
    const filter: Record<string, unknown> = { _id: id, isDeleted: false };
    const doc = await this.groupModel
      .findOneAndUpdate(
        filter,
        { isDeleted: true, deletedAt: new Date(), deletedBy, modifiedBy: deletedBy },
        { new: true },
      )
      .exec();
    if (!doc) return false;
    // Cascade soft-delete memberships of this group.
    const memberFilter: Record<string, unknown> = {
      group: new Types.ObjectId(id),
      isDeleted: false,
    };
    await this.membershipModel.updateMany(memberFilter, {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy,
      modifiedBy: deletedBy,
    });
    return true;
  }

  // ── Memberships ─────────────────────────────────────────────────────

  async countMemberships(
    groupId: string,
    status: GroupMembershipStatus,
  ): Promise<number> {
    const filter: Record<string, unknown> = {
      group: new Types.ObjectId(groupId),
      membershipStatus: status,
      isDeleted: false,
    };
    return this.membershipModel.countDocuments(filter).exec();
  }

  /** Active OR pending membership for a (group, user) pair, if any. */
  async findLiveMembership(
    groupId: string,
    userId: string,
  ): Promise<GroupMembershipDocument | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const filter: Record<string, unknown> = {
      group: new Types.ObjectId(groupId),
      user: new Types.ObjectId(userId),
      isDeleted: false,
    };
    return this.membershipModel.findOne(filter).exec();
  }

  async findMembershipById(id: string): Promise<GroupMembershipDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const filter: Record<string, unknown> = { _id: id, isDeleted: false };
    return this.membershipModel.findOne(filter).exec();
  }

  /** Upsert a single membership per (group, user); revives a soft-deleted row. */
  async upsertMembership(input: {
    groupId: string;
    userId: string;
    status: GroupMembershipStatus;
    requestedBy: GroupMembershipOrigin;
    actorId: string;
  }): Promise<IGroupMembership> {
    const now = new Date();
    const filter: Record<string, unknown> = {
      group: new Types.ObjectId(input.groupId),
      user: new Types.ObjectId(input.userId),
    };
    const update: Record<string, unknown> = {
      $set: {
        membershipStatus: input.status,
        requestedBy: input.requestedBy,
        isDeleted: false,
        deletedAt: null,
        deletedBy: null,
        modifiedBy: input.actorId,
        modifiedAt: now,
      },
      $setOnInsert: {
        status: 'active',
        createdBy: input.actorId,
        createdAt: now,
      },
    };
    const doc = await this.membershipModel
      .findOneAndUpdate(filter, update, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      })
      .populate({ path: 'user', select: 'name email phone country' })
      .exec();
    return this.mapMembership(doc as GroupMembershipDocument);
  }

  async setMembershipStatus(
    id: string,
    status: GroupMembershipStatus,
    actorId: string,
  ): Promise<GroupMembershipDocument | null> {
    const filter: Record<string, unknown> = { _id: id, isDeleted: false };
    return this.membershipModel
      .findOneAndUpdate(
        filter,
        { membershipStatus: status, modifiedBy: actorId, modifiedAt: new Date() },
        { new: true },
      )
      .exec();
  }

  async softDeleteMembership(id: string, deletedBy: string): Promise<boolean> {
    const filter: Record<string, unknown> = { _id: id, isDeleted: false };
    const doc = await this.membershipModel
      .findOneAndUpdate(
        filter,
        { isDeleted: true, deletedAt: new Date(), deletedBy, modifiedBy: deletedBy },
        { new: true },
      )
      .exec();
    return !!doc;
  }

  async listMembers(
    groupId: string,
    status: GroupMembershipStatus,
  ): Promise<IGroupMembership[]> {
    const filter: Record<string, unknown> = {
      group: new Types.ObjectId(groupId),
      membershipStatus: status,
      isDeleted: false,
    };
    const docs = await this.membershipModel
      .find(filter)
      .sort({ createdAt: -1 })
      .populate({ path: 'user', select: 'name email phone country' })
      .exec();
    return docs.map((doc) => this.mapMembership(doc));
  }

  /** Distinct active-member user ids across all of an owner's (non-deleted) groups. */
  async memberUserIdsForOwner(ownerId: string): Promise<Types.ObjectId[]> {
    const pipeline: PipelineStage[] = [
      { $match: { owner: new Types.ObjectId(ownerId), isDeleted: false } },
      {
        $lookup: {
          from: 'group_memberships',
          let: { groupId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$group', '$$groupId'] },
                membershipStatus: 'active',
                isDeleted: false,
              },
            },
          ],
          as: 'memberships',
        },
      },
      { $unwind: '$memberships' },
      { $group: { _id: '$memberships.user' } },
    ];
    const rows = await this.groupModel.aggregate(pipeline).exec();
    return rows.map((r) => r._id as Types.ObjectId);
  }

  /** Owner's (non-deleted) groups, each with its active-member user ids. */
  async ownedGroupsWithMemberIds(
    ownerId: string,
  ): Promise<Array<{ id: string; name: string; memberIds: Types.ObjectId[] }>> {
    const pipeline: PipelineStage[] = [
      { $match: { owner: new Types.ObjectId(ownerId), isDeleted: false } },
      {
        $lookup: {
          from: 'group_memberships',
          let: { groupId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$group', '$$groupId'] },
                membershipStatus: 'active',
                isDeleted: false,
              },
            },
          ],
          as: 'memberships',
        },
      },
      { $sort: { createdAt: 1 } },
      { $project: { name: 1, memberIds: '$memberships.user' } },
    ];
    const rows = await this.groupModel.aggregate(pipeline).exec();
    return rows.map((r) => ({
      id: String(r._id),
      name: r.name as string,
      memberIds: (r.memberIds as Types.ObjectId[]) ?? [],
    }));
  }

  async ownedGroupCount(ownerId: string): Promise<number> {
    const filter: Record<string, unknown> = {
      owner: new Types.ObjectId(ownerId),
      isDeleted: false,
    };
    return this.groupModel.countDocuments(filter).exec();
  }

  /** Active-member user ids of a single group. */
  async activeMemberIds(groupId: string): Promise<Types.ObjectId[]> {
    const filter: Record<string, unknown> = {
      group: new Types.ObjectId(groupId),
      membershipStatus: 'active',
      isDeleted: false,
    };
    const docs = await this.membershipModel
      .find(filter)
      .select('user')
      .lean()
      .exec();
    return docs.map((d) => d.user as unknown as Types.ObjectId);
  }

  /** Number of groups a user is an active member of. */
  async activeMembershipCountForUser(userId: string): Promise<number> {
    const filter: Record<string, unknown> = {
      user: new Types.ObjectId(userId),
      membershipStatus: 'active',
      isDeleted: false,
    };
    return this.membershipModel.countDocuments(filter).exec();
  }

  // ── End-user views ──────────────────────────────────────────────────

  async listDiscoverable(
    userId: string,
    query: GroupQueryDto,
  ): Promise<{ groups: IDiscoverableGroup[]; total: number }> {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;
    const userObjectId = new Types.ObjectId(userId);

    const match: Record<string, unknown> = {
      isDeleted: false,
      owner: { $ne: userObjectId },
    };
    if (query.search) {
      match.name = { $regex: query.search, $options: 'i' };
    }

    const basePipeline: PipelineStage[] = [
      { $match: match },
      {
        $lookup: {
          from: 'users',
          localField: 'owner',
          foreignField: '_id',
          as: '_owner',
        },
      },
      { $unwind: { path: '$_owner', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'group_memberships',
          let: { groupId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$group', '$$groupId'] },
                    { $eq: ['$user', userObjectId] },
                  ],
                },
                isDeleted: false,
              },
            },
          ],
          as: '_myMembership',
        },
      },
      {
        $lookup: {
          from: 'group_memberships',
          let: { groupId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$group', '$$groupId'] },
                membershipStatus: 'active',
                isDeleted: false,
              },
            },
            { $count: 'count' },
          ],
          as: '_memberCount',
        },
      },
    ];

    const countResult = await this.groupModel
      .aggregate([...basePipeline, { $count: 'total' }])
      .exec();
    const total = (countResult[0]?.total as number | undefined) ?? 0;

    const rows = await this.groupModel
      .aggregate([
        ...basePipeline,
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: pageSize },
      ])
      .exec();

    const groups: IDiscoverableGroup[] = rows.map((row) => {
      const myMembership = (row._myMembership as Array<{ membershipStatus: GroupMembershipStatus }>)[0];
      const memberCount =
        (row._memberCount as Array<{ count: number }>)[0]?.count ?? 0;
      return {
        id: String(row._id),
        name: row.name as string,
        description: (row.description as string | null) ?? null,
        ownerName: (row._owner?.name as string | undefined) ?? '',
        memberCount,
        myStatus: myMembership?.membershipStatus ?? null,
      };
    });

    return { groups, total };
  }

  async listMyMemberships(userId: string): Promise<IMyMembership[]> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          user: new Types.ObjectId(userId),
          isDeleted: false,
        },
      },
      {
        $lookup: {
          from: 'groups',
          localField: 'group',
          foreignField: '_id',
          as: '_group',
        },
      },
      { $unwind: '$_group' },
      { $match: { '_group.isDeleted': false } },
      {
        $lookup: {
          from: 'users',
          localField: '_group.owner',
          foreignField: '_id',
          as: '_owner',
        },
      },
      { $unwind: { path: '$_owner', preserveNullAndEmptyArrays: true } },
      { $sort: { createdAt: -1 } },
    ];
    const rows = await this.membershipModel.aggregate(pipeline).exec();
    return rows.map((row) => ({
      id: String(row._id),
      group: String(row._group._id),
      groupName: row._group.name as string,
      ownerName: (row._owner?.name as string | undefined) ?? '',
      membershipStatus: row.membershipStatus as GroupMembershipStatus,
      createdAt: row.createdAt as Date | undefined,
    }));
  }

  // ── Mappers ─────────────────────────────────────────────────────────

  async setInviteCode(groupId: string, code: string): Promise<IGroup | null> {
    const filter: Record<string, unknown> = { _id: groupId, isDeleted: false };
    const doc = await this.groupModel
      .findOneAndUpdate(filter, { inviteCode: code }, { new: true })
      .exec();
    return doc ? this.mapGroup(doc) : null;
  }

  async findByInviteCode(code: string): Promise<GroupDocument | null> {
    const filter: Record<string, unknown> = { inviteCode: code, isDeleted: false };
    return this.groupModel.findOne(filter).exec();
  }

  private mapGroup(doc: GroupDocument): IGroup {
    return {
      id: String(doc._id),
      name: doc.name,
      description: doc.description ?? null,
      owner: String(doc.owner),
      inviteCode: doc.inviteCode ?? null,
      createdAt: doc.createdAt,
      modifiedAt: doc.modifiedAt,
    };
  }

  private mapMembership(doc: GroupMembershipDocument): IGroupMembership {
    const userRef = doc.user as unknown as
      | { _id: unknown; name?: string; email?: string; phone?: string | null; country?: string | null }
      | Types.ObjectId;
    const isPopulated =
      !!userRef && typeof userRef === 'object' && 'name' in userRef;

    return {
      id: String(doc._id),
      group: String(doc.group),
      membershipStatus: doc.membershipStatus,
      requestedBy: doc.requestedBy,
      user: isPopulated
        ? {
            id: String((userRef as { _id: unknown })._id),
            name: (userRef as { name?: string }).name ?? '',
            email: (userRef as { email?: string }).email ?? '',
            phone: (userRef as { phone?: string | null }).phone ?? null,
            country: (userRef as { country?: string | null }).country ?? null,
          }
        : { id: String(userRef), name: '', email: '', phone: null, country: null },
      createdAt: doc.createdAt,
    };
  }
}
