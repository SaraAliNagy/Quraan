import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuthUserRoleResponseDto {
  @ApiProperty({
    description: 'Role ID',
    example: '507f1f77bcf86cd799439012',
  })
  id!: string;

  @ApiProperty({
    description: 'Role name',
    example: 'Super Admin',
  })
  name!: string;

  @ApiProperty({
    description: 'Role slug',
    example: 'super-admin',
  })
  slug!: string;

  @ApiProperty({
    description: 'Role capability slugs',
    type: [String],
    example: ['super'],
  })
  capabilities!: string[];
}

export class AuthUserResponseDto {
  @ApiProperty({
    description: 'User ID',
    example: '507f1f77bcf86cd799439011',
  })
  id!: string;

  @ApiProperty({
    description: 'Full name',
    example: 'Super Admin',
  })
  name!: string;

  @ApiPropertyOptional({
    description: 'Phone number (optional)',
    example: '+201234567890',
    nullable: true,
  })
  phone!: string | null;

  @ApiProperty({
    description: 'Email address',
    example: 'user@example.com',
  })
  email!: string;

  @ApiProperty({
    description: 'User role information',
    type: AuthUserRoleResponseDto,
  })
  role!: AuthUserRoleResponseDto;
}

export class AuthResponseDto {
  @ApiProperty({
    description: 'JWT access token (short-lived)',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken!: string;

  @ApiProperty({
    description: 'JWT refresh token (long-lived, used to obtain new access tokens)',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  refreshToken!: string;

  @ApiProperty({
    description: 'Access token expiration time in seconds',
    example: 900,
  })
  expiresIn!: number;

  @ApiProperty({
    description: 'Authenticated user information',
    type: AuthUserResponseDto,
  })
  user!: AuthUserResponseDto;
}
