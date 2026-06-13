import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { PaginatedResponseDto } from '@/common';
import { RolesService } from '@/modules/roles/roles.service';
import { CapabilitiesRepository } from './capabilities.repository';
import { CapabilityQueryDto } from './dto/capability-query.dto';
import { UpdateCapabilityDto } from './dto/update-capability.dto';
import { ICapability } from './interfaces/capability.interface';

@Injectable()
export class CapabilitiesService {
  constructor(
    private readonly capabilitiesRepository: CapabilitiesRepository,
    @Inject(forwardRef(() => RolesService))
    private readonly rolesService: RolesService,
  ) {}

  async findAll(query: CapabilityQueryDto) {
    const { capabilities, total } =
      await this.capabilitiesRepository.findAll(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;

    return PaginatedResponseDto.paginated(
      capabilities,
      total,
      page,
      pageSize,
      'capabilities.read.success',
    );
  }

  async findOne(id: string): Promise<ICapability> {
    const capability = await this.capabilitiesRepository.findById(id);
    if (!capability) {
      throw new NotFoundException('errors.capabilities.notFound');
    }

    return capability;
  }

  async update(id: string, dto: UpdateCapabilityDto): Promise<ICapability> {
    const existing = await this.capabilitiesRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('errors.capabilities.notFound');
    }

    if (!existing.removable && dto.slug && dto.slug !== existing.slug) {
      throw new BadRequestException({
        errorCode: 'OPERATION_NOT_ALLOWED',
        message: 'errors.capabilities.slugImmutable',
      });
    }

    const capability = await this.capabilitiesRepository.update(id, dto);
    if (!capability) {
      throw new NotFoundException('errors.capabilities.notFound');
    }

    return capability;
  }

  async remove(id: string): Promise<ICapability> {
    const existing = await this.capabilitiesRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('errors.capabilities.notFound');
    }

    if (!existing.removable) {
      throw new BadRequestException({
        errorCode: 'OPERATION_NOT_ALLOWED',
        message: 'errors.capabilities.notRemovable',
      });
    }

    await this.rolesService.removeCapabilityFromAllRoles(existing.slug);

    const removed = await this.capabilitiesRepository.deleteById(id);
    if (!removed) {
      throw new NotFoundException('errors.capabilities.notFound');
    }

    return removed;
  }
}
