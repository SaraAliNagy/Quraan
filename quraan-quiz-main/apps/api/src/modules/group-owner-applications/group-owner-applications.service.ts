import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResponseDto, RequestContextService } from '@/common';
import { ErrorCode } from '@/common/constants/error-codes.constant';
import { SYSTEM_ROLE_SLUGS } from '@/common/constants/iam.constant';
import { RolesRepository } from '@/modules/roles/roles.repository';
import { UsersRepository } from '@/modules/users/users.repository';
import { ApplicationQueryDto } from './dto/application-query.dto';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ReviewApplicationDto } from './dto/review-application.dto';
import { IGroupOwnerApplication } from './interfaces/group-owner-application.interface';
import { GroupOwnerApplicationsRepository } from './group-owner-applications.repository';

@Injectable()
export class GroupOwnerApplicationsService {
  constructor(
    private readonly applicationsRepository: GroupOwnerApplicationsRepository,
    private readonly usersRepository: UsersRepository,
    private readonly rolesRepository: RolesRepository,
  ) {}

  private currentUserId(): string {
    const userId = RequestContextService.getUserId();
    if (!userId) {
      throw new ForbiddenException('errors.auth.missingUserContext');
    }
    return userId;
  }

  async apply(dto: CreateApplicationDto): Promise<IGroupOwnerApplication> {
    const userId = this.currentUserId();

    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('errors.auth.userNotFound');
    }
    if (
      user.role.slug === SYSTEM_ROLE_SLUGS.GROUP_OWNER ||
      user.role.slug === SYSTEM_ROLE_SLUGS.SUPER_ADMIN
    ) {
      throw new BadRequestException({
        errorCode: ErrorCode.ALREADY_GROUP_OWNER,
        message: 'errors.groupApplications.alreadyOwner',
      });
    }

    const pending = await this.applicationsRepository.findPendingByUser(userId);
    if (pending) {
      throw new ConflictException({
        errorCode: ErrorCode.APPLICATION_EXISTS,
        message: 'errors.groupApplications.exists',
      });
    }

    return this.applicationsRepository.create({
      userId,
      message: dto.message ?? null,
    });
  }

  async listMine(): Promise<IGroupOwnerApplication[]> {
    return this.applicationsRepository.findByUser(this.currentUserId());
  }

  async list(query: ApplicationQueryDto) {
    const { applications, total } =
      await this.applicationsRepository.findAll(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    return PaginatedResponseDto.paginated(
      applications,
      total,
      page,
      pageSize,
      'groupApplications.read.success',
    );
  }

  async approve(
    id: string,
    dto: ReviewApplicationDto,
  ): Promise<IGroupOwnerApplication> {
    const application = await this.requirePending(id);

    const ownerRole = await this.rolesRepository.findBySlug(
      SYSTEM_ROLE_SLUGS.GROUP_OWNER,
    );
    if (!ownerRole) {
      throw new NotFoundException('errors.roles.notFound');
    }

    // Promote the applicant to Group Owner.
    await this.usersRepository.update(
      String(application.user),
      { roleId: ownerRole.id },
      this.currentUserId(),
    );

    const updated = await this.applicationsRepository.review(
      id,
      'approved',
      this.currentUserId(),
      dto.reviewNote ?? null,
    );
    if (!updated) {
      throw new NotFoundException({
        errorCode: ErrorCode.APPLICATION_NOT_FOUND,
        message: 'errors.groupApplications.notFound',
      });
    }
    return updated;
  }

  async reject(
    id: string,
    dto: ReviewApplicationDto,
  ): Promise<IGroupOwnerApplication> {
    await this.requirePending(id);
    const updated = await this.applicationsRepository.review(
      id,
      'rejected',
      this.currentUserId(),
      dto.reviewNote ?? null,
    );
    if (!updated) {
      throw new NotFoundException({
        errorCode: ErrorCode.APPLICATION_NOT_FOUND,
        message: 'errors.groupApplications.notFound',
      });
    }
    return updated;
  }

  private async requirePending(id: string) {
    const application = await this.applicationsRepository.findById(id);
    if (!application) {
      throw new NotFoundException({
        errorCode: ErrorCode.APPLICATION_NOT_FOUND,
        message: 'errors.groupApplications.notFound',
      });
    }
    if (application.applicationStatus !== 'pending') {
      throw new BadRequestException({
        errorCode: ErrorCode.APPLICATION_NOT_PENDING,
        message: 'errors.groupApplications.notPending',
      });
    }
    return application;
  }
}
