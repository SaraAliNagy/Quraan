import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Transform } from 'class-transformer';
import { IBaseDocument } from '../interfaces/base.interface';

/**
 * BaseDto
 *
 * The serialization layer for all document responses.
 * Every entity DTO should extend this class.
 *
 * WHY THIS EXISTS:
 * - Ensures every API response includes the base audit fields
 * - Controls serialization via class-transformer (@Exclude/@Expose)
 * - Provides consistent Swagger documentation for shared fields
 *
 * HOW IT WORKS WITH class-transformer:
 * - @Exclude() at class level means: hide everything by default
 * - @Expose() on individual fields means: only show these
 * - This is a whitelist approach — safer than blacklist because new fields
 *   added to the DB document won't accidentally leak into API responses
 *
 * USAGE:
 * ```typescript
 * @Exclude()
 * export class UserDto extends BaseDto {
 *   @Expose()
 *   @ApiProperty({ description: 'Username' })
 *   username: string;
 *
 *   // password is NOT exposed — it won't appear in responses
 *   password: string;
 * }
 * ```
 */
@Exclude()
export class BaseDto implements IBaseDocument {
  @ApiProperty({
    description: 'Unique document identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @Expose()
  id!: string;

  @ApiProperty({
    description: 'Document status',
    example: 'active',
  })
  @Expose()
  status!: string;

  @ApiProperty({
    description: 'Whether the document is soft-deleted',
    example: false,
  })
  @Expose()
  isDeleted!: boolean;

  @ApiProperty({
    description: 'Timestamp when the document was soft-deleted',
    example: '2025-01-15T10:30:00.000Z',
    required: false,
  })
  @Expose()
  @Transform(({ value }) => value?.toISOString?.() ?? value)
  deletedAt?: Date;

  @ApiProperty({
    description: 'ID of the user who soft-deleted the document',
    example: '507f1f77bcf86cd799439011',
    required: false,
  })
  @Expose()
  deletedBy?: string;

  @ApiProperty({
    description: 'ID of the user who created the document',
    example: '507f1f77bcf86cd799439011',
  })
  @Expose()
  createdBy!: string;

  @ApiProperty({
    description: 'ID of the user who last modified the document',
    example: '507f1f77bcf86cd799439011',
  })
  @Expose()
  modifiedBy!: string;

  @ApiProperty({
    description: 'Document creation timestamp',
    example: '2025-01-15T10:30:00.000Z',
  })
  @Expose()
  @Transform(({ value }) => value?.toISOString?.() ?? value)
  createdAt!: Date;

  @ApiProperty({
    description: 'Document last modification timestamp',
    example: '2025-01-15T10:30:00.000Z',
  })
  @Expose()
  @Transform(({ value }) => value?.toISOString?.() ?? value)
  modifiedAt!: Date;
}
