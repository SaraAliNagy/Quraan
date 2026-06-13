import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ description: 'User full name', minLength: 2, maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    description: 'Phone number in E.164 format (optional)',
    example: '+201234567890',
  })
  @ValidateIf((o: RegisterDto) => o.phone != null && o.phone !== '')
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  @IsOptional()
  phone?: string;

  @ApiProperty({
    description: 'Email address',
    example: 'user@example.com',
  })
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    description: 'Password — min 6 chars, at least one letter and one number',
    minLength: 6,
    maxLength: 128,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(128)
  @Matches(/^(?=.*[a-zA-Z])(?=.*\d).{6,}$/, { message: 'Password must be at least 6 characters and contain at least one letter and one number.' })
  password!: string;
}
