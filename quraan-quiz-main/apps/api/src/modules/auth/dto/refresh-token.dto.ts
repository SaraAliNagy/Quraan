import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * RefreshTokenDto
 *
 * Validates the refresh token request body.
 *
 * WHY THE TOKEN COMES IN THE BODY (not headers/cookies):
 * - Explicit: the client knows they're sending a refresh token, not an access token
 * - Stateless: no dependency on cookie configuration (SameSite, Secure, domain)
 * - Mobile-friendly: mobile apps often struggle with cookie management
 * - Clear API contract: Swagger documents it as a body parameter
 *
 * ALTERNATIVE: Cookie-based refresh tokens
 * Some projects prefer sending the refresh token in an httpOnly cookie for
 * XSS protection. If your project needs this, modify the refresh endpoint
 * to read from `req.cookies` instead of the body. The trade-off is added
 * complexity around cookie configuration and CORS.
 */
export class RefreshTokenDto {
  @ApiProperty({
    description: 'Refresh token to generate a new access token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  @IsString()
  @IsNotEmpty({ message: 'Refresh token is required' })
  refreshToken!: string;
}
