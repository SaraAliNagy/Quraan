import { ApiProperty } from '@nestjs/swagger';
import { LocalizationService } from '../i18n/localization.service';
import { TranslationKey, TranslationParams } from '../i18n';

/**
 * BaseResponseDto<T>
 *
 * The universal response envelope for all API responses.
 *
 * WHY A GENERIC WRAPPER:
 * - Frontend/mobile developers write ONE response handler for all endpoints
 * - Consistent contract: { success, message, data, timestamp }
 * - The `data` field is typed: BaseResponseDto<UserDto> gives you type safety
 *   all the way from the controller to the frontend
 *
 * WHY NOT JUST RETURN DATA DIRECTLY:
 * - No metadata: you lose `success`, `message`, `timestamp`
 * - Error ambiguity: a 200 with `null` data — is that success or failure?
 * - Pagination: you need a place for pagination metadata alongside the data
 *
 * USAGE:
 * ```typescript
 * // In a service or controller helper:
 * return BaseResponseDto.success(userData, 'auth.me.success');
 *
 * // Paginated:
 * return PaginatedResponseDto.paginated(users, total, page, pageSize, 'users.read.success');
 * ```
 */
export class BaseResponseDto<T = any> {
  @ApiProperty({
    description: 'Whether the operation was successful',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Human-readable response message',
    example: 'Operation completed successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Response payload',
  })
  data: T;

  @ApiProperty({
    description: 'Response timestamp in ISO 8601 format',
    example: '2025-01-15T10:30:00.000Z',
  })
  timestamp: string;

  constructor(data: T, message: string, success = true) {
    this.success = success;
    this.message = message;
    this.data = data;
    this.timestamp = new Date().toISOString();
  }

  /**
   * Factory method for successful responses.
   * Preferred over using the constructor directly — communicates intent clearly.
   */
  static success<T>(
    data: T,
    messageOrKey: TranslationKey | string = 'common.operationSuccess',
    params?: TranslationParams,
  ): BaseResponseDto<T> {
    return new BaseResponseDto<T>(
      data,
      LocalizationService.translate(messageOrKey, params),
      true,
    );
  }
}

/**
 * IPaginationMeta
 *
 * Pagination metadata returned alongside paginated results.
 * Provides everything the frontend needs to render pagination controls.
 */
export interface IPaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * PaginatedResponseDto<T>
 *
 * Extends BaseResponseDto for list endpoints that support pagination.
 * The `data` field contains the array of items, and `pagination` contains metadata.
 */
export class PaginatedResponseDto<T = any> extends BaseResponseDto<T[]> {
  @ApiProperty({
    description: 'Pagination metadata',
    type: 'object',
    properties: {
      total: { type: 'number', example: 100, description: 'Total number of matching documents' },
      page: { type: 'number', example: 1, description: 'Current page number' },
      pageSize: { type: 'number', example: 10, description: 'Items per page' },
      totalPages: { type: 'number', example: 10, description: 'Total number of pages' },
    },
  })
  pagination: IPaginationMeta;

  constructor(data: T[], pagination: IPaginationMeta, message: string, success = true) {
    super(data, message, success);
    this.pagination = pagination;
  }

  /**
   * Factory method for paginated responses.
   * Calculates totalPages automatically.
   *
   * @param data - Array of items for the current page
   * @param total - Total number of matching documents (not just this page)
   * @param page - Current page number
   * @param pageSize - Number of items per page
   * @param message - Human-readable message
   */
  static paginated<T>(
    data: T[],
    total: number,
    page: number,
    pageSize: number,
    messageOrKey: TranslationKey | string = 'common.recordsRetrieved',
    params?: TranslationParams,
  ): PaginatedResponseDto<T> {
    const totalPages = Math.ceil(total / pageSize);
    return new PaginatedResponseDto<T>(
      data,
      { total, page, pageSize, totalPages },
      LocalizationService.translate(messageOrKey, params),
      true,
    );
  }
}
