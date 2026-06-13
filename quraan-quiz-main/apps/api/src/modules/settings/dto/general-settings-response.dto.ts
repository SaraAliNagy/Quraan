import { ApiProperty } from '@nestjs/swagger';

export class AllowedFiltersResponseDto {
  @ApiProperty() questionType!: boolean;
  @ApiProperty() level!: boolean;
  @ApiProperty() part!: boolean;
  @ApiProperty() hizb!: boolean;
  @ApiProperty() quarter!: boolean;
  @ApiProperty() surah!: boolean;
}

export class GeneralSettingsResponseDto {
  @ApiProperty({ type: AllowedFiltersResponseDto })
  allowedFilters!: AllowedFiltersResponseDto;

  @ApiProperty()
  quizQuestionsCount!: number;

  @ApiProperty({ description: 'Seconds per question. 0 = no timer.' })
  questionTimeSeconds!: number;

  @ApiProperty({ description: 'Whether users can navigate back to previous questions.' })
  allowGoBack!: boolean;

  @ApiProperty({ description: 'Max active members allowed in a single group.' })
  maxMembersPerGroup!: number;

  @ApiProperty({ description: 'Max groups a single group owner may create.' })
  maxGroupsPerOwner!: number;

  @ApiProperty({ description: 'Max groups a single end user may join (1-10).' })
  maxGroupsPerEndUser!: number;

  @ApiProperty({ required: false })
  updatedAt?: Date;
}
