import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { QuizAnswerDto } from './save-quiz-answers.dto';

export class SubmitWithLoginDto {
  @ApiProperty({
    description:
      'Login identifier — either an email address or a phone number in E.164 format',
    example: '+201234567890',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(254)
  identifier!: string;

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
