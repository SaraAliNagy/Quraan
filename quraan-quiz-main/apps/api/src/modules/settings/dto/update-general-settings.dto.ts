import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  MAX_MAX_GROUPS_PER_END_USER,
  MAX_MAX_GROUPS_PER_OWNER,
  MAX_MAX_MEMBERS_PER_GROUP,
  MAX_QUESTION_TIME_SECONDS,
  MAX_QUIZ_QUESTIONS_COUNT,
  MIN_MAX_GROUPS_PER_END_USER,
  MIN_MAX_GROUPS_PER_OWNER,
  MIN_MAX_MEMBERS_PER_GROUP,
  MIN_QUIZ_QUESTIONS_COUNT,
} from '../interfaces/general-settings.interface';

export class AllowedFiltersDto {
  @ApiPropertyOptional({
    description: 'Allow filtering quizzes by question type entity.',
  })
  @IsOptional()
  @IsBoolean()
  questionType?: boolean;

  @ApiPropertyOptional({
    description: 'Allow filtering quizzes by difficulty level.',
  })
  @IsOptional()
  @IsBoolean()
  level?: boolean;

  @ApiPropertyOptional({
    description: 'Allow filtering quizzes by Quran part (juz).',
  })
  @IsOptional()
  @IsBoolean()
  part?: boolean;

  @ApiPropertyOptional({
    description: 'Allow filtering quizzes by hizb.',
  })
  @IsOptional()
  @IsBoolean()
  hizb?: boolean;

  @ApiPropertyOptional({
    description: 'Allow filtering quizzes by quarter.',
  })
  @IsOptional()
  @IsBoolean()
  quarter?: boolean;

  @ApiPropertyOptional({
    description: 'Allow filtering quizzes by surah.',
  })
  @IsOptional()
  @IsBoolean()
  surah?: boolean;
}

export class UpdateGeneralSettingsDto {
  @ApiPropertyOptional({ type: AllowedFiltersDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AllowedFiltersDto)
  allowedFilters?: AllowedFiltersDto;

  @ApiPropertyOptional({
    description: 'Number of questions per quiz.',
    minimum: MIN_QUIZ_QUESTIONS_COUNT,
    maximum: MAX_QUIZ_QUESTIONS_COUNT,
  })
  @IsOptional()
  @IsInt()
  @Min(MIN_QUIZ_QUESTIONS_COUNT)
  @Max(MAX_QUIZ_QUESTIONS_COUNT)
  quizQuestionsCount?: number;

  @ApiPropertyOptional({
    description: 'Seconds per question. 0 = no timer.',
    minimum: 0,
    maximum: MAX_QUESTION_TIME_SECONDS,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_QUESTION_TIME_SECONDS)
  questionTimeSeconds?: number;

  @ApiPropertyOptional({ description: 'Allow users to navigate back to previous questions.' })
  @IsOptional()
  @IsBoolean()
  allowGoBack?: boolean;

  @ApiPropertyOptional({
    description: 'Max active members allowed in a single group.',
    minimum: MIN_MAX_MEMBERS_PER_GROUP,
    maximum: MAX_MAX_MEMBERS_PER_GROUP,
  })
  @IsOptional()
  @IsInt()
  @Min(MIN_MAX_MEMBERS_PER_GROUP)
  @Max(MAX_MAX_MEMBERS_PER_GROUP)
  maxMembersPerGroup?: number;

  @ApiPropertyOptional({
    description: 'Max groups a single group owner may create.',
    minimum: MIN_MAX_GROUPS_PER_OWNER,
    maximum: MAX_MAX_GROUPS_PER_OWNER,
  })
  @IsOptional()
  @IsInt()
  @Min(MIN_MAX_GROUPS_PER_OWNER)
  @Max(MAX_MAX_GROUPS_PER_OWNER)
  maxGroupsPerOwner?: number;

  @ApiPropertyOptional({
    description: 'Max groups a single end user may join (1-10).',
    minimum: MIN_MAX_GROUPS_PER_END_USER,
    maximum: MAX_MAX_GROUPS_PER_END_USER,
  })
  @IsOptional()
  @IsInt()
  @Min(MIN_MAX_GROUPS_PER_END_USER)
  @Max(MAX_MAX_GROUPS_PER_END_USER)
  maxGroupsPerEndUser?: number;
}
