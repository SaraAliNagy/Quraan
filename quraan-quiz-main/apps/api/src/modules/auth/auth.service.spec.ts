import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import type Redis from 'ioredis';
import { ErrorCode } from '@/common/constants/error-codes.constant';
import {
  SYSTEM_CAPABILITIES,
  SYSTEM_ROLE_SLUGS,
} from '@/common/constants/iam.constant';
import { MailService } from '@/modules/mail/mail.service';
import { RolesRepository } from '@/modules/roles/roles.repository';
import { UsersRepository } from '@/modules/users/users.repository';
import { AuthService } from './auth.service';
import { SessionDocument } from './schemas/session.schema';

describe('AuthService', () => {
  let service: AuthService;
  let sessionModel: jest.Mocked<Pick<Model<SessionDocument>, 'create'>>;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync' | 'verifyAsync'>>;
  let configService: jest.Mocked<Pick<ConfigService, 'get'>>;
  let usersRepository: jest.Mocked<UsersRepository>;
  let rolesRepository: jest.Mocked<RolesRepository>;
  let redis: jest.Mocked<Pick<Redis, 'get' | 'set' | 'del'>>;
  let mailService: jest.Mocked<Pick<MailService, 'sendPasswordReset'>>;

  beforeEach(() => {
    sessionModel = {
      create: jest.fn(),
    };

    jwtService = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn(),
    };

    configService = {
      get: jest.fn(),
    };

    usersRepository = {
      findByPhone: jest.fn(),
      findByEmail: jest.fn(),
      findByIdentifier: jest.fn(),
      create: jest.fn(),
    } as unknown as jest.Mocked<UsersRepository>;

    rolesRepository = {
      findBySlug: jest.fn(),
    } as unknown as jest.Mocked<RolesRepository>;

    redis = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
    };

    mailService = {
      sendPasswordReset: jest.fn(),
    };

    service = new AuthService(
      sessionModel as unknown as Model<SessionDocument>,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
      usersRepository,
      rolesRepository,
      redis as unknown as Redis,
      mailService as unknown as MailService,
      { log: jest.fn().mockResolvedValue(undefined) } as any, // AuditLogService
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('assigns the seeded end-user role during self-registration', async () => {
    const endUserRole = {
      id: 'role-end-user',
      name: 'End User',
      slug: SYSTEM_ROLE_SLUGS.END_USER,
      description: 'Default role assigned to self-registered users',
      capabilities: [SYSTEM_CAPABILITIES.QUESTIONS_LIST],
      removable: false,
    };
    const createdUser = {
      id: 'user-1',
      name: 'Quiz Player',
      phone: '+201234567890',
      email: 'quiz.player@example.test',
      role: {
        id: endUserRole.id,
        name: endUserRole.name,
        slug: endUserRole.slug,
        capabilities: endUserRole.capabilities,
      },
      address: null,
      isActive: true,
      status: 'active',
      isDeleted: false,
      createdBy: 'self-register',
      modifiedBy: 'self-register',
      createdAt: new Date(),
      modifiedAt: new Date(),
    };

    // register() order: findByEmail (conflict) → findByPhone (conflict) → create → findByEmail (lookup)
    usersRepository.findByEmail
      .mockResolvedValueOnce(null)             // 1st: email conflict check → no conflict
      .mockResolvedValueOnce(createdUser as never); // 2nd: post-create user lookup
    usersRepository.findByPhone.mockResolvedValue(null); // phone conflict check → no conflict
    rolesRepository.findBySlug.mockResolvedValue(endUserRole as never);
    usersRepository.create.mockResolvedValue(createdUser as never);

    jest.spyOn(service, 'hashPassword').mockResolvedValue('hashed-password');
    jest.spyOn(service, 'generateTokens').mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    jest
      .spyOn(
        service as unknown as {
          createSession: (...args: unknown[]) => Promise<void>;
        },
        'createSession',
      )
      .mockResolvedValue(undefined);

    const result = await service.register({
      name: createdUser.name,
      phone: createdUser.phone,
      email: createdUser.email,
      password: 'ChangeMe123!',
    });

    expect(rolesRepository.findBySlug).toHaveBeenCalledWith(
      SYSTEM_ROLE_SLUGS.END_USER,
    );
    expect(usersRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: createdUser.name,
        phone: createdUser.phone,
        email: createdUser.email,
        password: 'hashed-password',
        roleId: endUserRole.id,
      }),
      'self-register',
    );
    expect(result.user.role).toEqual(createdUser.role);
  });

  it('returns role capabilities in the login payload', async () => {
    const password = 'ChangeMe123!';
    const user = {
      id: 'user-admin',
      name: 'Dashboard Admin',
      phone: '+201111111111',
      email: 'dashboard.admin@example.test',
      password: await bcrypt.hash(password, 1),
      role: {
        id: 'role-admin',
        name: 'Dashboard Admin',
        slug: 'dashboard-admin',
        capabilities: [
          SYSTEM_CAPABILITIES.DASHBOARD_ACCESS,
          SYSTEM_CAPABILITIES.QUESTIONS_READ,
        ],
      },
      address: null,
      isActive: true,
      status: 'active',
      isDeleted: false,
      createdBy: 'seeder-system',
      modifiedBy: 'seeder-system',
      createdAt: new Date(),
      modifiedAt: new Date(),
    };

    usersRepository.findByIdentifier.mockResolvedValue(user as never);
    jest.spyOn(service, 'generateTokens').mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    jest
      .spyOn(
        service as unknown as {
          createSession: (...args: unknown[]) => Promise<void>;
        },
        'createSession',
      )
      .mockResolvedValue(undefined);

    const result = await service.login(user.phone, password);

    expect(result.user.role.capabilities).toEqual(user.role.capabilities);
  });

  it('fails registration when the default signup role is missing', async () => {
    usersRepository.findByEmail.mockResolvedValue(null); // email conflict check → no conflict
    usersRepository.findByPhone.mockResolvedValue(null); // phone conflict check → no conflict
    rolesRepository.findBySlug.mockResolvedValue(null);

    await expect(
      service.register({
        name: 'Quiz Player',
        phone: '+201234567890',
        email: 'quiz.player@example.test',
        password: 'ChangeMe123!',
      }),
    ).rejects.toMatchObject({
      response: {
        errorCode: ErrorCode.INTERNAL_ERROR,
        message: 'errors.http.internalServer',
      },
    });

    expect(usersRepository.create).not.toHaveBeenCalled();
  });
});
