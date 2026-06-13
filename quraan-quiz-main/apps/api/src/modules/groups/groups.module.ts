import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  QuizAttempt,
  QuizAttemptSchema,
} from '@/modules/quiz-attempts/schemas/quiz-attempt.schema';
import { UsersModule } from '@/modules/users/users.module';
import { SettingsModule } from '@/modules/settings';
import { GroupsController } from './groups.controller';
import { GroupsDashboardService } from './groups-dashboard.service';
import { GroupsRepository } from './groups.repository';
import { GroupsService } from './groups.service';
import { Group, GroupSchema } from './schemas/group.schema';
import {
  GroupMembership,
  GroupMembershipSchema,
} from './schemas/group-membership.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Group.name, schema: GroupSchema },
      { name: GroupMembership.name, schema: GroupMembershipSchema },
      // Reuse the QuizAttempt model for scoped dashboard aggregations.
      { name: QuizAttempt.name, schema: QuizAttemptSchema },
    ]),
    UsersModule,
    SettingsModule,
  ],
  controllers: [GroupsController],
  providers: [GroupsService, GroupsDashboardService, GroupsRepository],
  exports: [GroupsService, GroupsRepository],
})
export class GroupsModule {}
