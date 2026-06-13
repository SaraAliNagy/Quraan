/**
 * Common Module — Barrel Export
 *
 * This file provides clean imports for all base/common utilities.
 *
 * Instead of:
 *   import { BaseDto } from '@/common/dtos/base.dto';
 *   import { BaseSchema } from '@/common/schemas/base.schema';
 *   import { ErrorCode } from '@/common/constants/error-codes.constant';
 *
 * You can do:
 *   import { BaseDto, BaseSchema, ErrorCode } from '@/common';
 *
 * WHY BARREL EXPORTS:
 * - Cleaner imports across the codebase
 * - Abstracts internal file structure (you can reorganize files without
 *   breaking imports in consuming modules)
 * - Single place to see everything the common module provides
 */

// ── Interfaces ───────────────────────────────────────────────────────
export { IBaseDocument, IBaseQueryOptions } from './interfaces/base.interface';

// ── DTOs ─────────────────────────────────────────────────────────────
export { BaseDto } from './dtos/base.dto';
export { BaseQueryOptionsDto } from './dtos/base-query.dto';
export { LocalizedTextDto } from './dtos/localized-text.dto';
export {
  BaseResponseDto,
  PaginatedResponseDto,
  IPaginationMeta,
} from './dtos/base-response.dto';
export { BaseErrorResponseDto } from './dtos/base-error-response.dto';

// ── Schemas ──────────────────────────────────────────────────────────
export { BaseSchema } from './schemas/base.schema';

// ── Filters ──────────────────────────────────────────────────────────
export { HttpExceptionFilter } from './filters/http-exception.filter';

// ── Interceptors ─────────────────────────────────────────────────────
export { LoggingInterceptor } from './interceptors/logging.interceptor';
export { AuditInterceptor } from './interceptors/audit.interceptor';

// ── Decorators ───────────────────────────────────────────────────────
export { FilterParam } from './decorators/filter-param.decorator';
export { SkipAudit, SKIP_AUDIT_KEY } from './decorators/skip-audit.decorator';

// ── Context ──────────────────────────────────────────────────────────
export {
  RequestContext,
  RequestContextService,
} from './context/request-context.service';
export { RequestContextMiddleware } from './context/request-context.middleware';

// ── Constants ────────────────────────────────────────────────────────
export { ErrorCode } from './constants/error-codes.constant';
export { AuditAction } from './constants/audit-actions.constant';
export {
  normalizeComparableText,
  normalizeLocalizedText,
} from './utils/localized-text.util';

// —— Localization ——————————————————————————————————————————————————————————————
export {
  LocalizationService,
  DEFAULT_LANGUAGE,
  LANGUAGE_HEADER,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  TranslationParams,
  TranslationKey,
} from './i18n';
