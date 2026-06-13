import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsISO8601, IsOptional, IsString, Max, Min } from 'class-validator';
import { BaseQueryOptionsDto } from '@/common';

export class GroupSubmissionsQueryDto extends BaseQueryOptionsDto {
  @ApiPropertyOptional({ description: 'Restrict to a single owned group.' })
  @IsOptional()
  @IsString()
  groupId?: string;

  @ApiPropertyOptional({ description: 'Only submissions on/after this date (ISO 8601).' })
  @IsOptional()
  @IsISO8601()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Only submissions on/before this date (ISO 8601).' })
  @IsOptional()
  @IsISO8601()
  dateTo?: string;

  @ApiPropertyOptional({ description: 'Minimum score percentage.', minimum: 0, maximum: 100 })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value == null ? undefined : Number(value)))
  @Min(0)
  @Max(100)
  minPercentage?: number;

  @ApiPropertyOptional({ description: 'Maximum score percentage.', minimum: 0, maximum: 100 })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value == null ? undefined : Number(value)))
  @Min(0)
  @Max(100)
  maxPercentage?: number;
}
