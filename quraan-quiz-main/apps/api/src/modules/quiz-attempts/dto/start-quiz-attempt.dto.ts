import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { QuizFiltersDto } from './quiz-filters.dto';

export class StartQuizAttemptDto {
  @ApiProperty({ type: QuizFiltersDto })
  @ValidateNested()
  @Type(() => QuizFiltersDto)
  filters!: QuizFiltersDto;
}
