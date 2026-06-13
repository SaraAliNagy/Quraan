import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { RequestContextService } from '@/common';
import { UsersRepository } from '@/modules/users/users.repository';
import { SettingsRepository } from '@/modules/settings';
import { GroupsService } from './groups.service';
import { GroupsRepository } from './groups.repository';

describe('GroupsService', () => {
  let service: GroupsService;
  let groupsRepository: jest.Mocked<GroupsRepository>;
  let usersRepository: jest.Mocked<UsersRepository>;
  let settingsRepository: jest.Mocked<SettingsRepository>;

  const OWNER_ID = '5f1d7f3b2c8a4b1a2c3d4e5f';
  const OTHER_ID = '5f1d7f3b2c8a4b1a2c3d4e60';

  beforeEach(() => {
    groupsRepository = {
      findGroupById: jest.fn(),
      createGroup: jest.fn(),
      findLiveMembership: jest.fn(),
      upsertMembership: jest.fn(),
      softDeleteMembership: jest.fn(),
      findMembershipById: jest.fn(),
      setMembershipStatus: jest.fn(),
      countMemberships: jest.fn().mockResolvedValue(0),
      activeMembershipCountForUser: jest.fn().mockResolvedValue(0),
      ownedGroupCount: jest.fn().mockResolvedValue(0),
      listMembers: jest.fn(),
    } as unknown as jest.Mocked<GroupsRepository>;

    usersRepository = {
      findByIdentifier: jest.fn(),
    } as unknown as jest.Mocked<UsersRepository>;

    settingsRepository = {
      findGeneralOrCreate: jest.fn().mockResolvedValue({
        maxMembersPerGroup: 100,
        maxGroupsPerOwner: 100,
        maxGroupsPerEndUser: 10,
      }),
    } as unknown as jest.Mocked<SettingsRepository>;

    service = new GroupsService(
      groupsRepository,
      usersRepository,
      settingsRepository,
    );

    jest.spyOn(RequestContextService, 'getUserId').mockReturnValue(OWNER_ID);
  });

  afterEach(() => jest.restoreAllMocks());

  describe('ownership enforcement', () => {
    it('forbids access to a group owned by someone else', async () => {
      groupsRepository.findGroupById.mockResolvedValue({
        _id: 'g1',
        owner: OTHER_ID,
      } as any);

      await expect(service.getGroup('g1')).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws NotFound for a missing group', async () => {
      groupsRepository.findGroupById.mockResolvedValue(null);
      await expect(service.getGroup('missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('addMember', () => {
    beforeEach(() => {
      groupsRepository.findGroupById.mockResolvedValue({
        _id: 'g1',
        owner: OWNER_ID,
      } as any);
    });

    it('adds an existing user as an active member', async () => {
      usersRepository.findByIdentifier.mockResolvedValue({ id: OTHER_ID } as any);
      groupsRepository.findLiveMembership.mockResolvedValue(null);
      groupsRepository.upsertMembership.mockResolvedValue({ id: 'm1' } as any);

      await service.addMember('g1', { identifier: 'user@example.com' });

      expect(groupsRepository.upsertMembership).toHaveBeenCalledWith(
        expect.objectContaining({
          groupId: 'g1',
          userId: OTHER_ID,
          status: 'active',
          requestedBy: 'owner',
        }),
      );
    });

    it('rejects adding a user who is already an active member', async () => {
      usersRepository.findByIdentifier.mockResolvedValue({ id: OTHER_ID } as any);
      groupsRepository.findLiveMembership.mockResolvedValue({
        membershipStatus: 'active',
      } as any);

      await expect(
        service.addMember('g1', { identifier: 'user@example.com' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown identifier', async () => {
      usersRepository.findByIdentifier.mockResolvedValue(null);
      await expect(
        service.addMember('g1', { identifier: 'nobody@example.com' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('requestJoin', () => {
    it('rejects joining a group you own', async () => {
      groupsRepository.findGroupById.mockResolvedValue({
        _id: 'g1',
        owner: OWNER_ID,
      } as any);

      await expect(service.requestJoin('g1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('creates a pending request originated by the user', async () => {
      groupsRepository.findGroupById.mockResolvedValue({
        _id: 'g1',
        owner: OTHER_ID,
      } as any);
      groupsRepository.findLiveMembership.mockResolvedValue(null);
      groupsRepository.upsertMembership.mockResolvedValue({ id: 'm1' } as any);

      await service.requestJoin('g1');

      expect(groupsRepository.upsertMembership).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'pending', requestedBy: 'user' }),
      );
    });
  });

  describe('leave', () => {
    it('throws when there is no membership to leave', async () => {
      groupsRepository.findLiveMembership.mockResolvedValue(null);
      await expect(service.leave('g1')).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
