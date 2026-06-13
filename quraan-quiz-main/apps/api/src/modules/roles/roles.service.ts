import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResponseDto } from '@/common';
import { CapabilitiesRepository } from '@/modules/capabilities/capabilities.repository';
import { CreateRoleDto } from './dto/create-role.dto';
import { RoleQueryDto } from './dto/role-query.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { IRole } from './interfaces/role.interface';
import { RolesRepository } from './roles.repository';

@Injectable()
export class RolesService {
  constructor(
    private readonly rolesRepository: RolesRepository,
    private readonly capabilitiesRepository: CapabilitiesRepository,
  ) {}

  async findAll(query: RoleQueryDto) {
    const { roles, total } = await this.rolesRepository.findAll(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;

    return PaginatedResponseDto.paginated(
      roles,
      total,
      page,
      pageSize,
      'roles.read.success',
    );
  }

  async findOne(id: string): Promise<IRole> {
    const role = await this.rolesRepository.findById(id);
    if (!role) {
      throw new NotFoundException('errors.roles.notFound');
    }

    return role;
  }

  async create(dto: CreateRoleDto): Promise<IRole> {
    const existing = await this.rolesRepository.findBySlug(dto.slug);
    if (existing) {
      throw new ConflictException('errors.http.conflict');
    }

    await this.validateCapabilitiesExist(dto.capabilities ?? []);
    return this.rolesRepository.create(dto);
  }

  async update(id: string, dto: UpdateRoleDto): Promise<IRole> {
    const existing = await this.rolesRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('errors.roles.notFound');
    }

    if (!existing.removable && dto.slug && dto.slug !== existing.slug) {
      throw new BadRequestException({
        errorCode: 'OPERATION_NOT_ALLOWED',
        message: 'errors.roles.slugImmutable',
      });
    }

    if (dto.slug && dto.slug !== existing.slug) {
      const duplicate = await this.rolesRepository.findBySlug(dto.slug);
      if (duplicate) {
        throw new ConflictException('errors.http.conflict');
      }
    }

    if (dto.capabilities) {
      await this.validateCapabilitiesExist(dto.capabilities);
    }

    const updated = await this.rolesRepository.update(id, dto);
    if (!updated) {
      throw new NotFoundException('errors.roles.notFound');
    }

    return updated;
  }

  async remove(id: string): Promise<IRole> {
    const existing = await this.rolesRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('errors.roles.notFound');
    }

    if (!existing.removable) {
      throw new BadRequestException({
        errorCode: 'OPERATION_NOT_ALLOWED',
        message: 'errors.roles.notRemovable',
      });
    }

    const inUse = await this.rolesRepository.isRoleInUse(id);
    if (inUse) {
      throw new BadRequestException({
        errorCode: 'OPERATION_NOT_ALLOWED',
        message: 'errors.roles.inUse',
      });
    }

    const deleted = await this.rolesRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException('errors.roles.notFound');
    }

    return deleted;
  }

  async removeCapabilityFromAllRoles(slug: string): Promise<void> {
    await this.rolesRepository.removeCapabilityFromAll(slug);
  }

  private async validateCapabilitiesExist(slugs: string[]): Promise<void> {
    const checks = await Promise.all(
      slugs.map((slug) => this.capabilitiesRepository.findBySlug(slug)),
    );
    const missing = slugs.find((_, index) => !checks[index]);

    if (missing) {
      throw new BadRequestException({
        errorCode: 'INVALID_INPUT',
        message: 'errors.capabilities.notFound',
        details: { missingCapability: missing },
      });
    }
  }
}
