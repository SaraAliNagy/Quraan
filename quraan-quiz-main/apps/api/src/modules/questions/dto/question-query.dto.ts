import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { BaseQueryOptionsDto } from '@/common';
import { QUESTION_FORMATS, QUESTION_LEVELS, QuestionFormatDto } from './create-question.dto';

const DELETED_STATE_VALUES = ['active', 'deleted', 'all'] as const;

export class QuestionQueryDto extends BaseQueryOptionsDto {
  @ApiPropertyOptional({ description: 'Filter by serial number' })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  serialNumber?: number;

  @ApiPropertyOptional({ enum: QUESTION_LEVELS })
  @IsOptional()
  @IsEnum(QUESTION_LEVELS)
  level?: (typeof QUESTION_LEVELS)[number];

  @ApiPropertyOptional({ enum: QUESTION_FORMATS })
  @IsOptional()
  @IsEnum(QUESTION_FORMATS)
  format?: QuestionFormatDto;

  @ApiPropertyOptional({ description: 'Filter by question type ID' })
  @IsOptional()
  @IsMongoId()
  questionTypeId?: string;

  @ApiPropertyOptional({ description: 'Filter by part' })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  part?: number;

  @ApiPropertyOptional({ description: 'Filter by hizb' })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  hizb?: number;

  @ApiPropertyOptional({ description: 'Filter by quarter' })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  quarter?: number;

  @ApiPropertyOptional({ description: 'Filter by surah number' })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  surahNumber?: number;

  @ApiPropertyOptional({ enum: DELETED_STATE_VALUES })
  @IsOptional()
  @IsEnum(DELETED_STATE_VALUES)
  deletedState?: (typeof DELETED_STATE_VALUES)[number];
}
