import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RolesModule } from '@/modules/roles/roles.module';
import { CapabilitiesController } from './capabilities.controller';
import { CapabilitiesService } from './capabilities.service';
import { CapabilitiesRepository } from './capabilities.repository';
import {
  Capability,
  CapabilitySchema,
} from './schemas/capability.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Capability.name, schema: CapabilitySchema },
    ]),
    forwardRef(() => RolesModule),
  ],
  controllers: [CapabilitiesController],
  providers: [CapabilitiesService, CapabilitiesRepository],
  exports: [CapabilitiesService, CapabilitiesRepository],
})
export class CapabilitiesModule {}
