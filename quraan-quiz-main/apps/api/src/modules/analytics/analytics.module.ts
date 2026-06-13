import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '@/modules/users/schemas/user.schema';
import { Question, QuestionSchema } from '@/modules/questions/schemas/question.schema';
import { QuizAttempt, QuizAttemptSchema } from '@/modules/quiz-attempts/schemas/quiz-attempt.schema';
import { AuditLog, AuditLogSchema } from '@/modules/audit-log/schemas/audit-log.schema';
import { PageView, PageViewSchema } from '@/modules/tracking/schemas/page-view.schema';
import { Group, GroupSchema } from '@/modules/groups/schemas/group.schema';
import {
  GroupMembership,
  GroupMembershipSchema,
} from '@/modules/groups/schemas/group-membership.schema';
import {
  GroupOwnerApplication,
  GroupOwnerApplicationSchema,
} from '@/modules/group-owner-applications/schemas/group-owner-application.schema';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Question.name, schema: QuestionSchema },
      { name: QuizAttempt.name, schema: QuizAttemptSchema },
      { name: AuditLog.name, schema: AuditLogSchema },
      { name: PageView.name, schema: PageViewSchema },
      { name: Group.name, schema: GroupSchema },
      { name: GroupMembership.name, schema: GroupMembershipSchema },
      {
        name: GroupOwnerApplication.name,
        schema: GroupOwnerApplicationSchema,
      },
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
