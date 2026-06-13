import { randomBytes } from 'crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResponseDto, RequestContextService } from '@/common';
import { ErrorCode } from '@/common/constants/error-codes.constant';
import { UsersRepository } from '@/modules/users/users.repository';
import { SettingsRepository } from '@/modules/settings';
import { AddMemberDto } from './dto/add-member.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { GroupQueryDto } from './dto/group-query.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { IGroup } from './interfaces/group.interface';
import { GroupsRepository } from './groups.repository';
import { GroupDocument } from './schemas/group.schema';

@Injectable()
export class GroupsService {
  constructor(
    private readonly groupsRepository: GroupsRepository,
    private readonly usersRepository: UsersRepository,
    private readonly settingsRepository: SettingsRepository,
  ) {}

  private currentUserId(): string {
    const userId = RequestContextService.getUserId();
    if (!userId) {
      throw new ForbiddenException('errors.auth.missingUserContext');
    }
    return userId;
  }

  /** Fetch a group and assert the current user owns it. */
  private async requireOwnedGroup(id: string): Promise<GroupDocument> {
    const group = await this.groupsRepository.findGroupById(id);
    if (!group) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.notFound',
      });
    }
    if (String(group.owner) !== this.currentUserId()) {
      throw new ForbiddenException({
        errorCode: ErrorCode.NOT_GROUP_OWNER,
        message: 'errors.groups.notOwner',
      });
    }
    return group;
  }

  // ── Owner: groups CRUD ──────────────────────────────────────────────

  async createGroup(dto: CreateGroupDto): Promise<IGroup> {
    const ownerId = this.currentUserId();
    const settings = await this.settingsRepository.findGeneralOrCreate();
    const ownedCount = await this.groupsRepository.ownedGroupCount(ownerId);
    if (ownedCount >= settings.maxGroupsPerOwner) {
      throw new BadRequestException({
        errorCode: ErrorCode.GROUP_OWNER_LIMIT_REACHED,
        message: 'errors.groups.ownerLimit',
      });
    }
    return this.groupsRepository.createGroup({
      name: dto.name,
      description: dto.description ?? null,
      ownerId,
      createdBy: ownerId,
    });
  }

  // ── Admin (IAM workspace) ───────────────────────────────────────────

  async adminListGroups(query: GroupQueryDto) {
    const { groups, total } = await this.groupsRepository.findAllGroups(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    return PaginatedResponseDto.paginated(
      groups,
      total,
      page,
      pageSize,
      'groups.read.success',
    );
  }

  async adminDeleteGroup(id: string): Promise<void> {
    const group = await this.groupsRepository.findGroupById(id);
    if (!group) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.notFound',
      });
    }
    await this.groupsRepository.softDeleteGroup(id, this.currentUserId());
  }

  async listMyGroups(query: GroupQueryDto) {
    const ownerId = this.currentUserId();
    const { groups, total } = await this.groupsRepository.findOwnedGroups(
      ownerId,
      query,
    );
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    return PaginatedResponseDto.paginated(
      groups,
      total,
      page,
      pageSize,
      'groups.read.success',
    );
  }

  async getGroup(id: string): Promise<IGroup> {
    const group = await this.requireOwnedGroup(id);
    const [memberCount, pendingCount] = await Promise.all([
      this.groupsRepository.countMemberships(id, 'active'),
      this.groupsRepository.countMemberships(id, 'pending'),
    ]);
    return {
      id: String(group._id),
      name: group.name,
      description: group.description ?? null,
      owner: String(group.owner),
      inviteCode: group.inviteCode ?? null,
      memberCount,
      pendingCount,
      createdAt: group.createdAt,
      modifiedAt: group.modifiedAt,
    };
  }

  // ── Invitations ─────────────────────────────────────────────────────

  /** (Re)generate the group's invite code. Invalidates any previous link. */
  async generateInvite(id: string): Promise<{ inviteCode: string }> {
    await this.requireOwnedGroup(id);
    const code = randomBytes(16).toString('hex');
    const updated = await this.groupsRepository.setInviteCode(id, code);
    if (!updated) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.notFound',
      });
    }
    return { inviteCode: code };
  }

  async getInvitePreview(code: string) {
    const userId = this.currentUserId();
    const group = await this.groupsRepository.findByInviteCode(code);
    if (!group) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.inviteInvalid',
      });
    }
    const [memberCount, membership] = await Promise.all([
      this.groupsRepository.countMemberships(String(group._id), 'active'),
      this.groupsRepository.findLiveMembership(String(group._id), userId),
    ]);
    const ownerName = await this.resolveUserName(String(group.owner));
    return {
      id: String(group._id),
      name: group.name,
      description: group.description ?? null,
      ownerName,
      memberCount,
      alreadyMember: membership?.membershipStatus === 'active',
      isOwner: String(group.owner) === userId,
    };
  }

  /** Join a group via its invite code as an active member. */
  async joinByInvite(code: string) {
    const userId = this.currentUserId();
    const group = await this.groupsRepository.findByInviteCode(code);
    if (!group) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.inviteInvalid',
      });
    }
    const groupId = String(group._id);
    if (String(group.owner) === userId) {
      throw new BadRequestException({
        errorCode: ErrorCode.CANNOT_JOIN_OWN_GROUP,
        message: 'errors.groups.cannotJoinOwn',
      });
    }
    const existing = await this.groupsRepository.findLiveMembership(groupId, userId);
    if (existing && existing.membershipStatus === 'active') {
      throw new BadRequestException({
        errorCode: ErrorCode.ALREADY_MEMBER,
        message: 'errors.groups.alreadyMember',
      });
    }
    const settings = await this.settingsRepository.findGeneralOrCreate();
    const joinedCount =
      await this.groupsRepository.activeMembershipCountForUser(userId);
    if (joinedCount >= settings.maxGroupsPerEndUser) {
      throw new BadRequestException({
        errorCode: ErrorCode.GROUP_JOIN_LIMIT_REACHED,
        message: 'errors.groups.joinLimit',
      });
    }
    await this.assertMemberCapacity(groupId);
    return this.groupsRepository.upsertMembership({
      groupId,
      userId,
      status: 'active',
      requestedBy: 'invite',
      actorId: userId,
    });
  }

  private async resolveUserName(userId: string): Promise<string> {
    const names = await this.usersRepository.findNamesByIds([userId]);
    return names.get(userId) ?? '';
  }

  async updateGroup(id: string, dto: UpdateGroupDto): Promise<IGroup> {
    await this.requireOwnedGroup(id);
    const updated = await this.groupsRepository.updateGroup(
      id,
      { name: dto.name, description: dto.description },
      this.currentUserId(),
    );
    if (!updated) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.notFound',
      });
    }
    return updated;
  }

  async deleteGroup(id: string): Promise<void> {
    await this.requireOwnedGroup(id);
    await this.groupsRepository.softDeleteGroup(id, this.currentUserId());
  }

  // ── Owner: members & requests ───────────────────────────────────────

  async listMembers(id: string) {
    await this.requireOwnedGroup(id);
    return this.groupsRepository.listMembers(id, 'active');
  }

  async listRequests(id: string) {
    await this.requireOwnedGroup(id);
    return this.groupsRepository.listMembers(id, 'pending');
  }

  async addMember(id: string, dto: AddMemberDto) {
    const group = await this.requireOwnedGroup(id);
    const user = await this.usersRepository.findByIdentifier(dto.identifier.trim());
    if (!user) {
      throw new NotFoundException({
        errorCode: ErrorCode.MEMBERSHIP_NOT_FOUND,
        message: 'errors.groups.memberUserNotFound',
      });
    }
    if (user.id === String(group.owner)) {
      throw new BadRequestException({
        errorCode: ErrorCode.ALREADY_MEMBER,
        message: 'errors.groups.alreadyMember',
      });
    }
    const memberUserId = String(user.id);
    const existing = await this.groupsRepository.findLiveMembership(
      id,
      memberUserId,
    );
    if (existing && existing.membershipStatus === 'active') {
      throw new BadRequestException({
        errorCode: ErrorCode.ALREADY_MEMBER,
        message: 'errors.groups.alreadyMember',
      });
    }
    await this.assertMemberCapacity(id);
    return this.groupsRepository.upsertMembership({
      groupId: id,
      userId: memberUserId,
      status: 'active',
      requestedBy: 'owner',
      actorId: this.currentUserId(),
    });
  }

  async removeMember(id: string, userId: string): Promise<void> {
    await this.requireOwnedGroup(id);
    const membership = await this.groupsRepository.findLiveMembership(id, userId);
    if (!membership) {
      throw new NotFoundException({
        errorCode: ErrorCode.MEMBERSHIP_NOT_FOUND,
        message: 'errors.groups.membershipNotFound',
      });
    }
    await this.groupsRepository.softDeleteMembership(
      String(membership._id),
      this.currentUserId(),
    );
  }

  async acceptRequest(id: string, membershipId: string): Promise<void> {
    await this.requireOwnedGroup(id);
    const membership = await this.requirePendingRequest(id, membershipId);
    await this.assertMemberCapacity(id);
    await this.groupsRepository.setMembershipStatus(
      String(membership._id),
      'active',
      this.currentUserId(),
    );
  }

  async rejectRequest(id: string, membershipId: string): Promise<void> {
    await this.requireOwnedGroup(id);
    const membership = await this.requirePendingRequest(id, membershipId);
    await this.groupsRepository.softDeleteMembership(
      String(membership._id),
      this.currentUserId(),
    );
  }

  /** Throws when the group is already at the configured member cap. */
  private async assertMemberCapacity(groupId: string): Promise<void> {
    const settings = await this.settingsRepository.findGeneralOrCreate();
    const activeCount = await this.groupsRepository.countMemberships(
      groupId,
      'active',
    );
    if (activeCount >= settings.maxMembersPerGroup) {
      throw new BadRequestException({
        errorCode: ErrorCode.GROUP_MEMBER_LIMIT_REACHED,
        message: 'errors.groups.memberLimit',
      });
    }
  }

  private async requirePendingRequest(groupId: string, membershipId: string) {
    const membership = await this.groupsRepository.findMembershipById(membershipId);
    if (
      !membership ||
      String(membership.group) !== groupId ||
      membership.membershipStatus !== 'pending'
    ) {
      throw new NotFoundException({
        errorCode: ErrorCode.MEMBERSHIP_NOT_FOUND,
        message: 'errors.groups.membershipNotFound',
      });
    }
    return membership;
  }

  // ── End user: discover / join / leave ───────────────────────────────

  async discover(query: GroupQueryDto) {
    const userId = this.currentUserId();
    const { groups, total } = await this.groupsRepository.listDiscoverable(
      userId,
      query,
    );
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    return PaginatedResponseDto.paginated(
      groups,
      total,
      page,
      pageSize,
      'groups.discover.success',
    );
  }

  async requestJoin(groupId: string) {
    const userId = this.currentUserId();
    const group = await this.groupsRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundException({
        errorCode: ErrorCode.GROUP_NOT_FOUND,
        message: 'errors.groups.notFound',
      });
    }
    if (String(group.owner) === userId) {
      throw new BadRequestException({
        errorCode: ErrorCode.CANNOT_JOIN_OWN_GROUP,
        message: 'errors.groups.cannotJoinOwn',
      });
    }
    const existing = await this.groupsRepository.findLiveMembership(groupId, userId);
    if (existing) {
      throw new BadRequestException({
        errorCode: ErrorCode.ALREADY_MEMBER,
        message: 'errors.groups.alreadyMember',
      });
    }
    const settings = await this.settingsRepository.findGeneralOrCreate();
    const joinedCount =
      await this.groupsRepository.activeMembershipCountForUser(userId);
    if (joinedCount >= settings.maxGroupsPerEndUser) {
      throw new BadRequestException({
        errorCode: ErrorCode.GROUP_JOIN_LIMIT_REACHED,
        message: 'errors.groups.joinLimit',
      });
    }
    return this.groupsRepository.upsertMembership({
      groupId,
      userId,
      status: 'pending',
      requestedBy: 'user',
      actorId: userId,
    });
  }

  async myMemberships() {
    return this.groupsRepository.listMyMemberships(this.currentUserId());
  }

  async leave(groupId: string): Promise<void> {
    const userId = this.currentUserId();
    const membership = await this.groupsRepository.findLiveMembership(groupId, userId);
    if (!membership) {
      throw new NotFoundException({
        errorCode: ErrorCode.MEMBERSHIP_NOT_FOUND,
        message: 'errors.groups.membershipNotFound',
      });
    }
    await this.groupsRepository.softDeleteMembership(String(membership._id), userId);
  }
}
