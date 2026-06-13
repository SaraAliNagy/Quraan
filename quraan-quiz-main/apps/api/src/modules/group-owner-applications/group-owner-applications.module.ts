import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RolesModule } from '@/modules/roles/roles.module';
import { UsersModule } from '@/modules/users/users.module';
import { GroupOwnerApplicationsController } from './group-owner-applications.controller';
import { GroupOwnerApplicationsRepository } from './group-owner-applications.repository';
import { GroupOwnerApplicationsService } from './group-owner-applications.service';
import {
  GroupOwnerApplication,
  GroupOwnerApplicationSchema,
} from './schemas/group-owner-application.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: GroupOwnerApplication.name,
        schema: GroupOwnerApplicationSchema,
      },
    ]),
    UsersModule,
    RolesModule,
  ],
  controllers: [GroupOwnerApplicationsController],
  providers: [
    GroupOwnerApplicationsService,
    GroupOwnerApplicationsRepository,
  ],
  exports: [GroupOwnerApplicationsService],
})
export class GroupOwnerApplicationsModule {}
