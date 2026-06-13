import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuditLogService } from '@/modules/audit-log';
import { AuditAction, PaginatedResponseDto } from '@/common';
import { RequestContextService } from '@/common/context/request-context.service';
import { RolesRepository } from '@/modules/roles/roles.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserQueryDto } from './dto/user-query.dto';
import { IUser } from './interfaces/user.interface';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  private readonly BCRYPT_SALT_ROUNDS = 12;

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly rolesRepository: RolesRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(query: UserQueryDto) {
    const { users, total } = await this.usersRepository.findAll(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;

    return PaginatedResponseDto.paginated(
      users,
      total,
      page,
      pageSize,
      'users.read.success',
    );
  }

  async findOne(id: string): Promise<IUser> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('errors.users.notFound');
    }

    return user;
  }

  async create(dto: CreateUserDto): Promise<IUser> {
    if (dto.phone) await this.assertPhoneAvailable(dto.phone);
    await this.assertEmailAvailable(dto.email);
    await this.assertRoleExists(dto.roleId);

    const createdBy = this.getCurrentUserId();
    const password = await bcrypt.hash(dto.password, this.BCRYPT_SALT_ROUNDS);

    const user = await this.usersRepository.create(
      {
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        password,
        roleId: dto.roleId,
        address: dto.address,
      },
      createdBy,
    );

    await this.auditLogService.log({
      entityType: 'User',
      entityId: this.requireEntityId(user),
      action: AuditAction.CREATE,
      snapshot: user,
    });

    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<IUser> {
    const existing = await this.usersRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('errors.users.notFound');
    }

    if (dto.phone && dto.phone !== existing.phone) {
      await this.assertPhoneAvailable(dto.phone, id);
    }

    if (dto.email && dto.email !== existing.email) {
      await this.assertEmailAvailable(dto.email, id);
    }

    if (dto.roleId) {
      await this.assertRoleExists(dto.roleId);
    }

    const before = await this.usersRepository.findRawById(id);
    if (!before) {
      throw new NotFoundException('errors.users.notFound');
    }

    const updated = await this.usersRepository.update(
      id,
      {
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        roleId: dto.roleId,
        address: dto.address,
        isActive: dto.isActive,
      },
      this.getCurrentUserId(),
    );

    if (!updated) {
      throw new NotFoundException('errors.users.notFound');
    }

    const after = await this.usersRepository.findRawById(id);
    if (!after) {
      throw new NotFoundException('errors.users.notFound');
    }

    const changes = this.auditLogService.calculateChanges(before, after);
    if (changes) {
      await this.auditLogService.log({
        entityType: 'User',
        entityId: this.requireEntityId(updated, id),
        action: AuditAction.UPDATE,
        changes,
      });
    }

    return updated;
  }

  async remove(id: string): Promise<IUser> {
    const deleted = await this.usersRepository.softDelete(id, this.getCurrentUserId());
    if (!deleted) {
      throw new NotFoundException('errors.users.notFound');
    }

    await this.auditLogService.log({
      entityType: 'User',
      entityId: this.requireEntityId(deleted, id),
      action: AuditAction.DELETE,
    });

    return deleted;
  }

  async resetPassword(id: string, newPassword: string): Promise<void> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('errors.users.notFound');
    }
    const hashed = await bcrypt.hash(newPassword, this.BCRYPT_SALT_ROUNDS);
    await this.usersRepository.updatePassword(id, hashed);

    await this.auditLogService.log({
      entityType: 'User',
      entityId: id,
      action: AuditAction.PASSWORD_CHANGE,
    });
  }

  async restore(id: string): Promise<IUser> {
    const restored = await this.usersRepository.restore(id, this.getCurrentUserId());
    if (!restored) {
      throw new NotFoundException('errors.users.notFound');
    }

    await this.auditLogService.log({
      entityType: 'User',
      entityId: this.requireEntityId(restored, id),
      action: AuditAction.RESTORE,
    });

    return restored;
  }

  private async assertPhoneAvailable(
    phone: string,
    excludeUserId?: string,
  ): Promise<void> {
    const existing = await this.usersRepository.findByPhone(phone);
    if (existing && existing.id !== excludeUserId) {
      throw new ConflictException('errors.users.phoneTaken');
    }
  }

  private async assertEmailAvailable(
    email: string,
    excludeUserId?: string,
  ): Promise<void> {
    const existing = await this.usersRepository.findByEmail(email);
    if (existing && existing.id !== excludeUserId) {
      throw new ConflictException('errors.users.emailTaken');
    }
  }

  private async assertRoleExists(roleId: string): Promise<void> {
    const role = await this.rolesRepository.findById(roleId);
    if (!role) {
      throw new NotFoundException('errors.roles.notFound');
    }
  }

  private getCurrentUserId(): string {
    const userId = RequestContextService.getUserId();
    if (!userId) {
      throw new UnauthorizedException('errors.auth.missingUserContext');
    }
    return userId;
  }

  private requireEntityId(user: IUser, fallbackId?: string): string {
    if (user.id) {
      return user.id;
    }
    if (fallbackId) {
      return fallbackId;
    }
    throw new InternalServerErrorException('errors.users.notFound');
  }
}
