import { ApiProperty } from '@nestjs/swagger';
import { ErrorCode } from '../constants/error-codes.constant';

/**
 * BaseErrorResponseDto
 *
 * Standardized error response envelope for ALL API errors.
 *
 * WHY THIS STRUCTURE:
 * - `success: false` — frontend can check one field to branch logic
 * - `errorCode` — machine-readable code from ErrorCode enum, frontend uses this
 *   to decide what to show (e.g., TOKEN_EXPIRED → redirect to login)
 * - `requestId` — the correlation ID from RequestContext. This is the KEY
 *   for debugging. When a user reports "I got an error," you ask for the
 *   requestId and grep your logs. Without this, you're searching by timestamp
 *   and praying.
 * - `details` — structured error information (validation fields, paths, etc.)
 * - `timestamp` — when the error occurred (server time, not client time)
 *
 * DESIGN DECISION — Why `details` is a flexible object:
 * Different errors have different shapes:
 *   - Validation errors need `{ fields: { email: "must be valid" } }`
 *   - Auth errors need `{ path: "/api/auth/login" }`
 *   - System errors in dev need `{ stack: "..." }`
 * A rigid type would force us to add optional fields for every error type.
 * A Record<string, any> lets each error include what's relevant.
 */
export class BaseErrorResponseDto {
  @ApiProperty({
    description: 'Always false for error responses',
    example: false,
  })
  success: false;

  @ApiProperty({
    description: 'Machine-readable error code for programmatic handling',
    enum: ErrorCode,
    example: ErrorCode.VALIDATION_ERROR,
  })
  errorCode: string;

  @ApiProperty({
    description: 'HTTP status code',
    example: 400,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Human-readable error message',
    example: 'Validation failed',
  })
  message: string;

  @ApiProperty({
    description: 'Request correlation ID for log tracing',
    example: '1737123456789-abc123def',
  })
  requestId: string;

  @ApiProperty({
    description: 'Structured error details (varies by error type)',
    example: {
      fields: { email: 'must be a valid email' },
      path: '/api/v1/users',
    },
    required: false,
  })
  details?: Record<string, any>;

  @ApiProperty({
    description: 'Error timestamp in ISO 8601 format',
    example: '2025-01-15T10:30:00.000Z',
  })
  timestamp: string;

  constructor(params: {
    errorCode: string;
    statusCode: number;
    message: string;
    requestId: string;
    details?: Record<string, any>;
  }) {
    this.success = false;
    this.errorCode = params.errorCode;
    this.statusCode = params.statusCode;
    this.message = params.message;
    this.requestId = params.requestId;
    this.details = params.details;
    this.timestamp = new Date().toISOString();
  }
}
