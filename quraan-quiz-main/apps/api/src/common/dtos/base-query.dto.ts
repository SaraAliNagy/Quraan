import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { IBaseQueryOptions } from '../interfaces/base.interface';

/**
 * BaseQueryOptionsDto
 *
 * Standard query parameters for any list/search endpoint.
 *
 * WHY THIS IS SEPARATE FROM BaseDto:
 * - Single Responsibility: BaseDto handles response serialization,
 *   BaseQueryOptionsDto handles request query parsing
 * - They change for different reasons: BaseDto changes when the document shape changes,
 *   this DTO changes when query capabilities change
 *
 * DESIGN DECISIONS:
 * - `@Transform` on numeric fields: query params arrive as strings,
 *   we parse them to numbers here so services receive clean types
 * - `filters` is not validated here — it's extracted by the @FilterParam() decorator
 *   and validated per-module in each controller. This keeps the base generic.
 *
 * USAGE:
 * ```typescript
 * // In a controller
 * @Get()
 * findAll(
 *   @Query() query: BaseQueryOptionsDto,
 *   @FilterParam() filters?: Record<string, any>,
 * ) {
 *   return this.service.findAll({ ...query, filters });
 * }
 * ```
 */
export class BaseQueryOptionsDto implements IBaseQueryOptions {
  @ApiProperty({
    description: 'Page number for pagination (1-based)',
    type: Number,
    default: 1,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  page?: number;

  @ApiProperty({
    description: 'Number of results per page',
    type: Number,
    default: 10,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  pageSize?: number;

  @ApiProperty({
    description: 'Offset for pagination (alternative to page-based)',
    type: Number,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  offset?: number;

  @ApiProperty({
    description: 'Search query string',
    type: String,
    required: false,
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiProperty({
    description: 'Field to sort by',
    type: String,
    required: false,
    example: 'createdAt',
  })
  @IsString()
  @IsOptional()
  sortBy?: string;

  @ApiProperty({
    description: 'Sort direction',
    enum: ['asc', 'desc'],
    default: 'desc',
    required: false,
  })
  @IsEnum(['asc', 'desc'])
  @IsOptional()
  sortDirection?: 'asc' | 'desc';

  // Filters are injected by @FilterParam() decorator — not part of query validation
  filters?: Record<string, any>;
}
