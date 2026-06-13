import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { BaseErrorResponseDto } from '../dtos/base-error-response.dto';
import { ErrorCode } from '../constants/error-codes.constant';
import { RequestContextService } from '../context/request-context.service';
import { LocalizationService } from '../i18n/localization.service';
import { SupportedLanguage, TranslationKey, TranslationParams } from '../i18n';

interface ExceptionResponseBody {
  message?: string | string[];
  messageKey?: string;
  messageParams?: TranslationParams;
  errorCode?: string;
  details?: Record<string, any>;
}

/**
 * HttpExceptionFilter
 *
 * Global exception filter that catches ALL exceptions (HTTP and unexpected)
 * and transforms them into a consistent BaseErrorResponseDto.
 *
 * WHY A GLOBAL FILTER:
 * - Single Responsibility: error formatting is handled in ONE place
 * - Consistency: every error response has the same shape, guaranteed
 * - Security: production errors never leak stack traces or internals
 * - Observability: every error is logged with context for debugging
 *
 * WHAT THIS CATCHES:
 * 1. HttpException (NestJS standard) — validation errors, 404s, auth failures, etc.
 * 2. Everything else — unhandled errors, MongoDB errors, third-party library crashes
 *
 * THE requestId CONNECTION:
 * This filter pulls the requestId from RequestContextService and includes it
 * in every error response. This closes the loop:
 *   Middleware sets requestId → Filter includes it in errors → Developer traces logs by requestId
 *
 * LOGGING STRATEGY:
 * - 5xx errors: logged as ERROR with stack trace (these are bugs, we need to investigate)
 * - 4xx errors: logged as WARN without stack (these are client mistakes, expected behavior)
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const requestId = RequestContextService.getRequestId();
    const errorResponse = this.buildErrorResponse(exception, status, request, requestId);

    this.logError(exception, request, status, requestId);

    response.status(status).json(errorResponse);
  }

  /**
   * Build the standardized error response.
   *
   * Handles three cases:
   * 1. Validation errors (class-validator) — extracts field-level errors
   * 2. Standard HTTP exceptions — maps to appropriate error codes
   * 3. Unknown errors — hides details in production, shows them in development
   */
  private buildErrorResponse(
    exception: unknown,
    status: number,
    request: Request,
    requestId: string,
  ): BaseErrorResponseDto {
    const language = RequestContextService.getLanguage();

    if (exception instanceof HttpException) {
      const responseBody = this.parseExceptionResponse(exception.getResponse());

      // Case 1: Validation errors from class-validator (ValidationPipe)
      if (Array.isArray(responseBody.message)) {
        return new BaseErrorResponseDto({
          errorCode: responseBody.errorCode || ErrorCode.VALIDATION_ERROR,
          statusCode: status,
          message: this.resolveValidationMessage(responseBody, language),
          requestId,
          details: {
            fields: this.formatValidationErrors(responseBody.message, language),
            ...this.buildDetails(request.url, responseBody.details),
          },
        });
      }

      // Case 2: Standard HTTP exception
      return new BaseErrorResponseDto({
        errorCode: this.resolveErrorCode(status, responseBody),
        statusCode: status,
        message: this.resolveHttpMessage(
          responseBody,
          exception.message,
          status,
          language,
        ),
        requestId,
        details: this.buildDetails(request.url, responseBody.details),
      });
    }

    // Case 3: Unknown/unexpected error
    const isProduction = process.env.NODE_ENV === 'production';

    return new BaseErrorResponseDto({
      errorCode: ErrorCode.INTERNAL_ERROR,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: isProduction
        ? LocalizationService.t('common.unexpectedError', undefined, language)
        : exception instanceof Error
          ? LocalizationService.translate(exception.message, undefined, language)
          : LocalizationService.t('errors.http.internalServer', undefined, language),
      requestId,
      details: isProduction
        ? this.buildDetails(request.url)
        : {
            ...this.buildDetails(request.url),
            ...(exception instanceof Error && { stack: exception.stack }),
          },
    });
  }

  /**
   * Map HTTP status codes to our ErrorCode enum.
   * This ensures we always use standardized codes even for generic NestJS exceptions.
   */
  private mapHttpStatusToErrorCode(status: number): string {
    const statusCodeMap: Record<number, ErrorCode> = {
      [HttpStatus.BAD_REQUEST]: ErrorCode.INVALID_INPUT,
      [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED,
      [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
      [HttpStatus.NOT_FOUND]: ErrorCode.RESOURCE_NOT_FOUND,
      [HttpStatus.CONFLICT]: ErrorCode.RESOURCE_CONFLICT,
      [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.RATE_LIMIT_EXCEEDED,
      [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
    };

    return statusCodeMap[status] || ErrorCode.INTERNAL_ERROR;
  }

  private mapHttpStatusToMessageKey(status: number): TranslationKey {
    const statusMessageMap: Partial<Record<number, TranslationKey>> = {
      [HttpStatus.BAD_REQUEST]: 'errors.http.badRequest',
      [HttpStatus.UNAUTHORIZED]: 'errors.http.unauthorized',
      [HttpStatus.FORBIDDEN]: 'errors.http.forbidden',
      [HttpStatus.NOT_FOUND]: 'errors.http.notFound',
      [HttpStatus.CONFLICT]: 'errors.http.conflict',
      [HttpStatus.TOO_MANY_REQUESTS]: 'errors.http.tooManyRequests',
      [HttpStatus.SERVICE_UNAVAILABLE]: 'errors.http.serviceUnavailable',
    };

    return statusMessageMap[status] || 'errors.http.internalServer';
  }

  private resolveErrorCode(
    status: number,
    responseBody: ExceptionResponseBody,
  ): string {
    return responseBody.errorCode || this.mapHttpStatusToErrorCode(status);
  }

  private resolveValidationMessage(
    responseBody: ExceptionResponseBody,
    language: SupportedLanguage,
  ): string {
    const keyOrMessage = responseBody.messageKey || 'common.validationFailed';
    return LocalizationService.translate(
      keyOrMessage,
      responseBody.messageParams,
      language,
    );
  }

  private resolveHttpMessage(
    responseBody: ExceptionResponseBody,
    fallbackMessage: string,
    status: number,
    language: SupportedLanguage,
  ): string {
    const keyOrMessage =
      responseBody.messageKey ||
      (typeof responseBody.message === 'string'
        ? responseBody.message
        : fallbackMessage) ||
      this.mapHttpStatusToMessageKey(status);

    return LocalizationService.translate(
      keyOrMessage,
      responseBody.messageParams,
      language,
    );
  }

  private buildDetails(path: string, details?: Record<string, any>) {
    return {
      path,
      ...(this.isObject(details) ? details : {}),
    };
  }

  private parseExceptionResponse(response: unknown): ExceptionResponseBody {
    if (typeof response === 'string') {
      return { message: response };
    }

    if (this.isObject(response)) {
      return response as ExceptionResponseBody;
    }

    return {};
  }

  private isObject(value: unknown): value is Record<string, any> {
    return typeof value === 'object' && value !== null;
  }

  /**
   * Parse class-validator messages into a structured field → error map.
   *
   * Input:  ['email must be an email', 'password must be longer than 8 characters']
   * Output: { email: 'must be an email', password: 'must be longer than 8 characters' }
   *
   * If a message doesn't match the expected pattern, it goes under 'general'.
   */
  private formatValidationErrors(
    messages: string[],
    language: SupportedLanguage,
  ): Record<string, string> {
    const errors: Record<string, string> = {};

    messages.forEach((message) => {
      const match = message.match(/^(\w+)\s+(.+)$/);
      if (match) {
        const [, field, error] = match;
        errors[field] = LocalizationService.translate(error, undefined, language);
      } else {
        errors['general'] = LocalizationService.translate(
          message,
          undefined,
          language,
        );
      }
    });

    return errors;
  }

  /**
   * Log the error with full context.
   * 5xx → ERROR level (bugs we need to fix)
   * 4xx → WARN level (client errors, expected behavior)
   */
  private logError(
    exception: unknown,
    request: Request,
    status: number,
    requestId: string,
  ) {
    const message = exception instanceof Error ? exception.message : 'Unknown error';
    const stack = exception instanceof Error ? exception.stack : undefined;

    const logContext = {
      requestId,
      language: RequestContextService.getLanguage(),
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      statusCode: status,
      ip: request.ip,
      userAgent: request.get('user-agent'),
    };

    if (status >= 500) {
      this.logger.error(
        `[${requestId}] ${request.method} ${request.url} — ${message}`,
        stack,
        JSON.stringify(logContext),
      );
    } else {
      this.logger.warn(
        `[${requestId}] ${request.method} ${request.url} — ${message}`,
        JSON.stringify(logContext),
      );
    }
  }
}
