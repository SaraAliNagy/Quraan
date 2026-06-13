import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  GeneralSettings,
  GeneralSettingsDocument,
} from './schemas/general-settings.schema';
import {
  DEFAULT_ALLOW_GO_BACK,
  DEFAULT_ALLOWED_FILTERS,
  DEFAULT_MAX_GROUPS_PER_END_USER,
  DEFAULT_MAX_GROUPS_PER_OWNER,
  DEFAULT_MAX_MEMBERS_PER_GROUP,
  DEFAULT_QUESTION_TIME_SECONDS,
  DEFAULT_QUIZ_QUESTIONS_COUNT,
  GENERAL_SETTINGS_KEY,
  IAllowedFilters,
  IGeneralSettings,
} from './interfaces/general-settings.interface';

interface UpdateGeneralSettingsInput {
  allowedFilters?: Partial<IAllowedFilters>;
  quizQuestionsCount?: number;
  questionTimeSeconds?: number;
  allowGoBack?: boolean;
  maxMembersPerGroup?: number;
  maxGroupsPerOwner?: number;
  maxGroupsPerEndUser?: number;
}

@Injectable()
export class SettingsRepository {
  constructor(
    @InjectModel(GeneralSettings.name)
    private readonly generalSettingsModel: Model<GeneralSettingsDocument>,
  ) {}

  async findGeneralOrCreate(): Promise<IGeneralSettings> {
    const doc = await this.generalSettingsModel
      .findOneAndUpdate(
        { key: GENERAL_SETTINGS_KEY },
        {
          $setOnInsert: {
            key: GENERAL_SETTINGS_KEY,
            allowedFilters: DEFAULT_ALLOWED_FILTERS,
            quizQuestionsCount: DEFAULT_QUIZ_QUESTIONS_COUNT,
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        },
      )
      .exec();

    return this.mapToEntity(doc);
  }

  async updateGeneral(
    input: UpdateGeneralSettingsInput,
  ): Promise<IGeneralSettings> {
    const setOps: Record<string, unknown> = {};

    if (input.allowedFilters) {
      for (const [key, value] of Object.entries(input.allowedFilters)) {
        if (typeof value === 'boolean') {
          setOps[`allowedFilters.${key}`] = value;
        }
      }
    }

    if (typeof input.quizQuestionsCount === 'number') {
      setOps.quizQuestionsCount = input.quizQuestionsCount;
    }
    if (typeof input.questionTimeSeconds === 'number') {
      setOps.questionTimeSeconds = input.questionTimeSeconds;
    }
    if (typeof input.allowGoBack === 'boolean') {
      setOps.allowGoBack = input.allowGoBack;
    }
    if (typeof input.maxMembersPerGroup === 'number') {
      setOps.maxMembersPerGroup = input.maxMembersPerGroup;
    }
    if (typeof input.maxGroupsPerOwner === 'number') {
      setOps.maxGroupsPerOwner = input.maxGroupsPerOwner;
    }
    if (typeof input.maxGroupsPerEndUser === 'number') {
      setOps.maxGroupsPerEndUser = input.maxGroupsPerEndUser;
    }

    const doc = await this.generalSettingsModel
      .findOneAndUpdate(
        { key: GENERAL_SETTINGS_KEY },
        Object.keys(setOps).length > 0
          ? { $set: setOps }
          : {},
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        },
      )
      .exec();

    return this.mapToEntity(doc);
  }

  private mapToEntity(doc: GeneralSettingsDocument): IGeneralSettings {
    return {
      allowedFilters: {
        questionType: doc.allowedFilters.questionType,
        level: doc.allowedFilters.level,
        part: doc.allowedFilters.part,
        hizb: doc.allowedFilters.hizb,
        quarter: doc.allowedFilters.quarter,
        surah: doc.allowedFilters.surah,
      },
      quizQuestionsCount: doc.quizQuestionsCount,
      questionTimeSeconds: doc.questionTimeSeconds ?? DEFAULT_QUESTION_TIME_SECONDS,
      allowGoBack: doc.allowGoBack ?? DEFAULT_ALLOW_GO_BACK,
      maxMembersPerGroup: doc.maxMembersPerGroup ?? DEFAULT_MAX_MEMBERS_PER_GROUP,
      maxGroupsPerOwner: doc.maxGroupsPerOwner ?? DEFAULT_MAX_GROUPS_PER_OWNER,
      maxGroupsPerEndUser:
        doc.maxGroupsPerEndUser ?? DEFAULT_MAX_GROUPS_PER_END_USER,
      updatedAt: doc.updatedAt,
    };
  }
}
