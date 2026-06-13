import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SettingsController } from './settings.controller';
import { SettingsRepository } from './settings.repository';
import { SettingsService } from './settings.service';
import {
  GeneralSettings,
  GeneralSettingsSchema,
} from './schemas/general-settings.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GeneralSettings.name, schema: GeneralSettingsSchema },
    ]),
  ],
  controllers: [SettingsController],
  providers: [SettingsService, SettingsRepository],
  exports: [SettingsService, SettingsRepository],
})
export class SettingsModule {}
