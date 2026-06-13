import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { BaseQueryOptionsDto } from '@/common';
import {
  GROUP_OWNER_APPLICATION_STATUSES,
  GroupOwnerApplicationStatus,
} from '../schemas/group-owner-application.schema';

export class ApplicationQueryDto extends BaseQueryOptionsDto {
  @ApiPropertyOptional({
    description: 'Filter by application status.',
    enum: GROUP_OWNER_APPLICATION_STATUSES,
  })
  @IsOptional()
  @IsEnum(GROUP_OWNER_APPLICATION_STATUSES)
  status?: GroupOwnerApplicationStatus;
}
