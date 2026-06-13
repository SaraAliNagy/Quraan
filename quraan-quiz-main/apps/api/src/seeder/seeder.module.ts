import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { configuration, validationSchema } from '@/config';
import { DatabaseModule } from '@/database/database.module';
import { CapabilitiesModule } from '@/modules/capabilities/capabilities.module';
import { RolesModule } from '@/modules/roles/roles.module';
import { UsersModule } from '@/modules/users/users.module';
import { AuditLogModule } from '@/modules/audit-log/audit-log.module';
import { QuestionTypesModule } from '@/modules/question-types';
import { QuestionsModule } from '@/modules/questions';
import { SettingsModule } from '@/modules/settings';
import { GroupsModule } from '@/modules/groups';
import { SeederService } from './seeder.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
      validationOptions: {
        abortEarly: false,
        allowUnknown: true,
      },
    }),
    DatabaseModule,
    AuditLogModule,
    CapabilitiesModule,
    RolesModule,
    UsersModule,
    QuestionTypesModule,
    QuestionsModule,
    SettingsModule,
    GroupsModule,
  ],
  providers: [SeederService],
})
export class SeederModule {}
