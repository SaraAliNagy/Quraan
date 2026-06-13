import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import {
  DEFAULT_ALLOW_GO_BACK,
  DEFAULT_MAX_GROUPS_PER_END_USER,
  DEFAULT_MAX_GROUPS_PER_OWNER,
  DEFAULT_MAX_MEMBERS_PER_GROUP,
  DEFAULT_QUESTION_TIME_SECONDS,
  DEFAULT_QUIZ_QUESTIONS_COUNT,
  GENERAL_SETTINGS_KEY,
  IAllowedFilters,
  MAX_MAX_GROUPS_PER_END_USER,
  MAX_MAX_GROUPS_PER_OWNER,
  MAX_MAX_MEMBERS_PER_GROUP,
  MAX_QUESTION_TIME_SECONDS,
  MAX_QUIZ_QUESTIONS_COUNT,
  MIN_MAX_GROUPS_PER_END_USER,
  MIN_MAX_GROUPS_PER_OWNER,
  MIN_MAX_MEMBERS_PER_GROUP,
  MIN_QUIZ_QUESTIONS_COUNT,
} from '../interfaces/general-settings.interface';

@Schema({
  collection: 'settings',
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class GeneralSettings {
  @Prop({
    type: String,
    required: true,
    unique: true,
    default: GENERAL_SETTINGS_KEY,
  })
  key!: string;

  @Prop({
    type: {
      questionType: { type: Boolean, required: true, default: true },
      level: { type: Boolean, required: true, default: true },
      part: { type: Boolean, required: true, default: true },
      hizb: { type: Boolean, required: true, default: true },
      quarter: { type: Boolean, required: true, default: true },
      surah: { type: Boolean, required: true, default: true },
    },
    required: true,
    _id: false,
  })
  allowedFilters!: IAllowedFilters;

  @Prop({
    type: Number,
    required: true,
    min: MIN_QUIZ_QUESTIONS_COUNT,
    max: MAX_QUIZ_QUESTIONS_COUNT,
    default: DEFAULT_QUIZ_QUESTIONS_COUNT,
  })
  quizQuestionsCount!: number;

  @Prop({
    type: Number,
    required: true,
    min: 0,
    max: MAX_QUESTION_TIME_SECONDS,
    default: DEFAULT_QUESTION_TIME_SECONDS,
  })
  questionTimeSeconds!: number;

  @Prop({
    type: Boolean,
    required: true,
    default: DEFAULT_ALLOW_GO_BACK,
  })
  allowGoBack!: boolean;

  @Prop({
    type: Number,
    required: true,
    min: MIN_MAX_MEMBERS_PER_GROUP,
    max: MAX_MAX_MEMBERS_PER_GROUP,
    default: DEFAULT_MAX_MEMBERS_PER_GROUP,
  })
  maxMembersPerGroup!: number;

  @Prop({
    type: Number,
    required: true,
    min: MIN_MAX_GROUPS_PER_OWNER,
    max: MAX_MAX_GROUPS_PER_OWNER,
    default: DEFAULT_MAX_GROUPS_PER_OWNER,
  })
  maxGroupsPerOwner!: number;

  @Prop({
    type: Number,
    required: true,
    min: MIN_MAX_GROUPS_PER_END_USER,
    max: MAX_MAX_GROUPS_PER_END_USER,
    default: DEFAULT_MAX_GROUPS_PER_END_USER,
  })
  maxGroupsPerEndUser!: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export type GeneralSettingsDocument = GeneralSettings & Document;
export const GeneralSettingsSchema = SchemaFactory.createForClass(GeneralSettings);
