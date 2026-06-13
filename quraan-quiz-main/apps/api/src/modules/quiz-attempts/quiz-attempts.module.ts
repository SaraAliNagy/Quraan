import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '@/modules/auth/auth.module';
import { Question, QuestionSchema } from '@/modules/questions/schemas/question.schema';
import { SettingsModule } from '@/modules/settings';
import { QuizAttemptsController } from './quiz-attempts.controller';
import { QuizAttemptsRepository } from './quiz-attempts.repository';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizAttempt, QuizAttemptSchema } from './schemas/quiz-attempt.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: QuizAttempt.name, schema: QuizAttemptSchema },
      // Reuse the Question model for $sample / countDocuments without importing
      // QuestionsModule (we don't need its services, only the model).
      { name: Question.name, schema: QuestionSchema },
    ]),
    AuthModule,
    SettingsModule,
  ],
  controllers: [QuizAttemptsController],
  providers: [QuizAttemptsService, QuizAttemptsRepository],
  exports: [QuizAttemptsService],
})
export class QuizAttemptsModule {}
