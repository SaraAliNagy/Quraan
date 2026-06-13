import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({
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
export class QuestionType {
  @Prop({
    type: {
      ar: { type: String, required: true, trim: true },
      en: { type: String, required: true, trim: true },
    },
    required: true,
  })
  name!: {
    ar: string;
    en: string;
  };

  @Prop({
    type: String,
    required: true,
    trim: true,
    unique: true,
    index: true,
  })
  normalizedNameAr!: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
    unique: true,
    index: true,
  })
  normalizedNameEn!: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export type QuestionTypeDocument = QuestionType & Document;
export const QuestionTypeSchema = SchemaFactory.createForClass(QuestionType);
