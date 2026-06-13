import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

const ANSWER_FORMATS = ['yes_no', 'single_choice', 'multi_choice'] as const;
export type QuizAnswerFormat = (typeof ANSWER_FORMATS)[number];

/**
 * Polymorphic answer DTO.
 *
 * Class-validator cannot express discriminated unions cleanly, so all fields
 * are optional here and the service layer enforces per-format consistency
 * against the snapshot stored on the attempt. The bounds here are coarse
 * safety checks against malformed payloads.
 */
export class QuizAnswerDto {
  @ApiProperty({ enum: ANSWER_FORMATS, required: false })
  @IsOptional()
  @IsEnum(ANSWER_FORMATS)
  format?: QuizAnswerFormat;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  boolean?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(15)
  selectedShuffledIndex?: number;

  @ApiProperty({ required: false, type: [Number] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(0)
  @ArrayMaxSize(16)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(15, { each: true })
  selectedShuffledIndices?: number[];
}

export class SaveQuizAnswersDto {
  @ApiProperty({
    description: 'Map of questionId → answer. Send only the answers that changed.',
    additionalProperties: { $ref: '#/components/schemas/QuizAnswerDto' },
  })
  @IsObject()
  answers!: Record<string, QuizAnswerDto>;
}
