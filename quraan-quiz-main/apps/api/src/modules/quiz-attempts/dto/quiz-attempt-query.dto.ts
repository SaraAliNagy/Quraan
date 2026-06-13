import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { BaseQueryOptionsDto } from '@/common';

export class AdminQuizAttemptQueryDto extends BaseQueryOptionsDto {
  @ApiPropertyOptional({ description: 'Search by user name or phone (case-insensitive).' })
  @IsOptional()
  @IsString()
  userSearch?: string;

  @ApiPropertyOptional({ description: 'Filter from this submitted date (ISO 8601).' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter up to this submitted date (ISO 8601).' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({ description: 'Minimum score percentage (0..100).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  minPercentage?: number;

  @ApiPropertyOptional({ description: 'Maximum score percentage (0..100).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  maxPercentage?: number;
}

export class MyQuizAttemptQueryDto extends BaseQueryOptionsDto {
  // Inherits page/pageSize/sortBy/sortDirection. No additional filters in v1.
  @ApiPropertyOptional({ description: 'Reserved for future use.' })
  @IsOptional()
  @Transform(({ value }) => value)
  _placeholder?: string;
}
