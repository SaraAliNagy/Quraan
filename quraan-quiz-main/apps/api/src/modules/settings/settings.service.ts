import { Injectable } from '@nestjs/common';
import { IGeneralSettings } from './interfaces/general-settings.interface';
import { SettingsRepository } from './settings.repository';
import { UpdateGeneralSettingsDto } from './dto/update-general-settings.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly settingsRepository: SettingsRepository) {}

  async getGeneralSettings(): Promise<IGeneralSettings> {
    return this.settingsRepository.findGeneralOrCreate();
  }

  async updateGeneralSettings(
    dto: UpdateGeneralSettingsDto,
  ): Promise<IGeneralSettings> {
    return this.settingsRepository.updateGeneral({
      allowedFilters: dto.allowedFilters,
      quizQuestionsCount: dto.quizQuestionsCount,
      questionTimeSeconds: dto.questionTimeSeconds,
      allowGoBack: dto.allowGoBack,
      maxMembersPerGroup: dto.maxMembersPerGroup,
      maxGroupsPerOwner: dto.maxGroupsPerOwner,
      maxGroupsPerEndUser: dto.maxGroupsPerEndUser,
    });
  }
}
