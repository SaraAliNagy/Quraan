import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QuestionTypesController } from './question-types.controller';
import { QuestionTypesRepository } from './question-types.repository';
import { QuestionTypesService } from './question-types.service';
import {
  QuestionType,
  QuestionTypeSchema,
} from './schemas/question-type.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: QuestionType.name, schema: QuestionTypeSchema },
    ]),
  ],
  controllers: [QuestionTypesController],
  providers: [QuestionTypesService, QuestionTypesRepository],
  exports: [QuestionTypesService, QuestionTypesRepository],
})
export class QuestionTypesModule {}
