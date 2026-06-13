import { BadRequestException, ConflictException } from '@nestjs/common';
import { RequestContextService } from '@/common';
import { SYSTEM_ROLE_SLUGS } from '@/common/constants/iam.constant';
import { RolesRepository } from '@/modules/roles/roles.repository';
import { UsersRepository } from '@/modules/users/users.repository';
import { GroupOwnerApplicationsService } from './group-owner-applications.service';
import { GroupOwnerApplicationsRepository } from './group-owner-applications.repository';

describe('GroupOwnerApplicationsService', () => {
  let service: GroupOwnerApplicationsService;
  let applicationsRepository: jest.Mocked<GroupOwnerApplicationsRepository>;
  let usersRepository: jest.Mocked<UsersRepository>;
  let rolesRepository: jest.Mocked<RolesRepository>;

  const USER_ID = '5f1d7f3b2c8a4b1a2c3d4e5f';

  beforeEach(() => {
    applicationsRepository = {
      findPendingByUser: jest.fn(),
      create: jest.fn(),
      findById: jest.fn(),
      review: jest.fn(),
    } as unknown as jest.Mocked<GroupOwnerApplicationsRepository>;

    usersRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<UsersRepository>;

    rolesRepository = {
      findBySlug: jest.fn(),
    } as unknown as jest.Mocked<RolesRepository>;

    service = new GroupOwnerApplicationsService(
      applicationsRepository,
      usersRepository,
      rolesRepository,
    );

    jest.spyOn(RequestContextService, 'getUserId').mockReturnValue(USER_ID);
  });

  afterEach(() => jest.restoreAllMocks());

  describe('apply', () => {
    it('rejects a user who is already a group owner', async () => {
      usersRepository.findById.mockResolvedValue({
        role: { slug: SYSTEM_ROLE_SLUGS.GROUP_OWNER },
      } as any);

      await expect(service.apply({})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects when a pending application already exists', async () => {
      usersRepository.findById.mockResolvedValue({
        role: { slug: SYSTEM_ROLE_SLUGS.END_USER },
      } as any);
      applicationsRepository.findPendingByUser.mockResolvedValue({ id: 'a1' } as any);

      await expect(service.apply({})).rejects.toBeInstanceOf(ConflictException);
    });

    it('creates an application for an eligible end user', async () => {
      usersRepository.findById.mockResolvedValue({
        role: { slug: SYSTEM_ROLE_SLUGS.END_USER },
      } as any);
      applicationsRepository.findPendingByUser.mockResolvedValue(null);
      applicationsRepository.create.mockResolvedValue({ id: 'a1' } as any);

      await service.apply({ message: 'please' });

      expect(applicationsRepository.create).toHaveBeenCalledWith({
        userId: USER_ID,
        message: 'please',
      });
    });
  });

  describe('approve', () => {
    it('promotes the applicant to the group-owner role', async () => {
      const applicantId = '5f1d7f3b2c8a4b1a2c3d4e60';
      applicationsRepository.findById.mockResolvedValue({
        _id: 'a1',
        user: applicantId,
        applicationStatus: 'pending',
      } as any);
      rolesRepository.findBySlug.mockResolvedValue({ id: 'role-owner' } as any);
      applicationsRepository.review.mockResolvedValue({ id: 'a1' } as any);

      await service.approve('a1', {});

      expect(rolesRepository.findBySlug).toHaveBeenCalledWith(
        SYSTEM_ROLE_SLUGS.GROUP_OWNER,
      );
      expect(usersRepository.update).toHaveBeenCalledWith(
        applicantId,
        { roleId: 'role-owner' },
        USER_ID,
      );
      expect(applicationsRepository.review).toHaveBeenCalledWith(
        'a1',
        'approved',
        USER_ID,
        null,
      );
    });

    it('rejects approving a non-pending application', async () => {
      applicationsRepository.findById.mockResolvedValue({
        _id: 'a1',
        user: 'u',
        applicationStatus: 'approved',
      } as any);

      await expect(service.approve('a1', {})).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
