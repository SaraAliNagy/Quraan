import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { LocalizedTextDto } from '@/common';

export const QUESTION_LEVELS = ['easy', 'medium', 'hard'] as const;
export const QUESTION_FORMATS = ['yes_no', 'single_choice', 'multi_choice'] as const;
export type QuestionFormatDto = (typeof QUESTION_FORMATS)[number];

export class CreateQuestionDto {
  @ApiProperty({ enum: QUESTION_FORMATS })
  @IsEnum(QUESTION_FORMATS)
  format!: QuestionFormatDto;

  @ApiProperty({ enum: QUESTION_LEVELS })
  @IsEnum(QUESTION_LEVELS)
  level!: (typeof QUESTION_LEVELS)[number];

  @ApiProperty({ minimum: 1, maximum: 30, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  part?: number;

  @ApiProperty({ minimum: 1, maximum: 60, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  hizb?: number;

  @ApiProperty({ minimum: 1, maximum: 120, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  quarter?: number;

  @ApiProperty({ minimum: 1, maximum: 114, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(114)
  surahNumber?: number;

  @ApiProperty({ description: 'Question type ID' })
  @IsMongoId()
  questionTypeId!: string;

  @ApiProperty({ type: LocalizedTextDto })
  @ValidateNested()
  @Type(() => LocalizedTextDto)
  text!: LocalizedTextDto;

  @ApiProperty({
    type: [LocalizedTextDto],
    required: false,
    description: 'Required for single_choice (2-4) and multi_choice (2-6); omit for yes_no',
  })
  @ValidateIf((o: CreateQuestionDto) => o.format !== 'yes_no')
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => LocalizedTextDto)
  options?: LocalizedTextDto[];

  @ApiProperty({ enum: [0, 1, 2, 3], required: false })
  @ValidateIf((o: CreateQuestionDto) => o.format === 'single_choice')
  @IsInt()
  @Min(0)
  @Max(3)
  correctAnswerIndex?: 0 | 1 | 2 | 3;

  @ApiProperty({ type: [Number], required: false, description: 'Required for multi_choice (>=2 unique indices)' })
  @ValidateIf((o: CreateQuestionDto) => o.format === 'multi_choice')
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  @IsInt({ each: true })
  @Min(0, { each: true })
  correctAnswerIndices?: number[];

  @ApiProperty({ type: Boolean, required: false, description: 'Required for yes_no questions' })
  @ValidateIf((o: CreateQuestionDto) => o.format === 'yes_no')
  @IsBoolean()
  correctBoolean?: boolean;
}
