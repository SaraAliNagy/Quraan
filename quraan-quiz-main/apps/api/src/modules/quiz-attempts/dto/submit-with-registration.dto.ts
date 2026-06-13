import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { QuizAnswerDto } from './save-quiz-answers.dto';

export class SubmitWithRegistrationDto {
  @ApiProperty({ description: 'User full name', minLength: 2, maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    description: 'Phone number in E.164 format (optional)',
    example: '+201234567890',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  phone?: string;

  @ApiProperty({ description: 'Email address', example: 'user@example.com' })
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ description: 'Password', minLength: 6, maxLength: 128 })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(128)
  password!: string;

  /** Final answers map merged into the attempt before grading. */
  @ApiProperty({
    required: false,
    additionalProperties: { $ref: '#/components/schemas/QuizAnswerDto' },
  })
  @IsOptional()
  @IsObject()
  answers?: Record<string, QuizAnswerDto>;
}
