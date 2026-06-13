import { ApiPropertyOptional } from '@nestjs/swagger';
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
  ValidateNested,
} from 'class-validator';
import { LocalizedTextDto } from '@/common';
import { QUESTION_FORMATS, QUESTION_LEVELS, QuestionFormatDto } from './create-question.dto';

export class UpdateQuestionDto {
  @ApiPropertyOptional({ enum: QUESTION_FORMATS })
  @IsOptional()
  @IsEnum(QUESTION_FORMATS)
  format?: QuestionFormatDto;

  @ApiPropertyOptional({ enum: QUESTION_LEVELS })
  @IsOptional()
  @IsEnum(QUESTION_LEVELS)
  level?: (typeof QUESTION_LEVELS)[number];

  @ApiPropertyOptional({ minimum: 1, maximum: 30 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  part?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 60 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  hizb?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 120 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  quarter?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 114 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(114)
  surahNumber?: number;

  @ApiPropertyOptional({ description: 'Question type ID' })
  @IsOptional()
  @IsMongoId()
  questionTypeId?: string;

  @ApiPropertyOptional({ type: LocalizedTextDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => LocalizedTextDto)
  text?: LocalizedTextDto;

  @ApiPropertyOptional({ type: [LocalizedTextDto], minItems: 2, maxItems: 6 })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => LocalizedTextDto)
  options?: LocalizedTextDto[];

  @ApiPropertyOptional({ enum: [0, 1, 2, 3] })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3)
  correctAnswerIndex?: 0 | 1 | 2 | 3;

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  @IsInt({ each: true })
  @Min(0, { each: true })
  correctAnswerIndices?: number[];

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @IsBoolean()
  correctBoolean?: boolean;
}
