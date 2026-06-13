import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { QUIZ_QUESTION_LEVELS, QuizQuestionLevelValue } from '../schemas/quiz-attempt.schema';

/**
 * Coerce a query param into an array.
 *
 * qs unwraps single-value query params into a scalar (e.g. `parts=1` → '1' instead of ['1']).
 * Without this transform, `@IsArray()` would reject the single-value case and the request
 * would 422, even though the user picked a valid filter. We normalize to an array first,
 * then the per-element validators (`@IsInt({ each })`, `@IsMongoId({ each })`, etc.)
 * handle each value.
 */
const toArray = <T>(mapper: (raw: unknown) => T) => ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') return undefined;
  const list = Array.isArray(value) ? value : [value];
  return list.map(mapper);
};

const toNumber = (raw: unknown): number => {
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? (raw as unknown as number) : parsed;
  }
  return raw as number;
};

const toString = (raw: unknown): string => String(raw);

export class QuizFiltersDto {
  @ApiPropertyOptional({ type: [String], description: 'Question type IDs (multi-select).' })
  @IsOptional()
  @Transform(toArray<string>(toString))
  @IsArray()
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsMongoId({ each: true })
  questionTypeIds?: string[];

  @ApiPropertyOptional({ enum: QUIZ_QUESTION_LEVELS, isArray: true })
  @IsOptional()
  @Transform(toArray<string>(toString))
  @IsArray()
  @ArrayMaxSize(3)
  @ArrayUnique()
  @IsEnum(QUIZ_QUESTION_LEVELS, { each: true })
  levels?: QuizQuestionLevelValue[];

  @ApiPropertyOptional({ type: [Number], description: 'Quran parts (juz) — multi-select [1..30].' })
  @IsOptional()
  @Transform(toArray<number>(toNumber))
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(30, { each: true })
  parts?: number[];

  @ApiPropertyOptional({ type: [Number], description: 'Hizb numbers — multi-select [1..60].' })
  @IsOptional()
  @Transform(toArray<number>(toNumber))
  @IsArray()
  @ArrayMaxSize(60)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(60, { each: true })
  hizbs?: number[];

  @ApiPropertyOptional({ type: [Number], description: 'Quarter numbers — multi-select [1..120].' })
  @IsOptional()
  @Transform(toArray<number>(toNumber))
  @IsArray()
  @ArrayMaxSize(120)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(120, { each: true })
  quarters?: number[];

  @ApiPropertyOptional({ type: [Number], description: 'Surah numbers — multi-select [1..114].' })
  @IsOptional()
  @Transform(toArray<number>(toNumber))
  @IsArray()
  @ArrayMaxSize(114)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(114, { each: true })
  surahNumbers?: number[];
}
