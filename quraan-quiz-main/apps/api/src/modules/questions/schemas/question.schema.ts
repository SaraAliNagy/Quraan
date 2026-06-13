import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { BaseSchema } from '@/common';
import { QuestionType } from '@/modules/question-types/schemas/question-type.schema';

const localizedTextField = {
  ar: { type: String, required: true, trim: true },
  en: { type: String, required: true, trim: true },
};

export const QUESTION_FORMATS = ['yes_no', 'single_choice', 'multi_choice'] as const;
export type QuestionFormat = (typeof QUESTION_FORMATS)[number];

@Schema()
export class Question extends BaseSchema {
  @Prop({
    type: Number,
    required: true,
    unique: true,
    index: true,
    min: 100000,
    max: 999999,
  })
  serialNumber!: number;

  @Prop({
    type: String,
    required: true,
    enum: QUESTION_FORMATS,
    default: 'single_choice',
    index: true,
  })
  format!: QuestionFormat;

  @Prop({
    type: String,
    required: true,
    enum: ['easy', 'medium', 'hard'],
    index: true,
  })
  level!: 'easy' | 'medium' | 'hard';

  @Prop({ type: Number, required: false, min: 1, max: 30, index: true, default: null })
  part!: number | null;

  @Prop({ type: Number, required: false, min: 1, max: 60, index: true, default: null })
  hizb!: number | null;

  @Prop({ type: Number, required: false, min: 1, max: 120, index: true, default: null })
  quarter!: number | null;

  @Prop({ type: Number, required: false, min: 1, max: 114, index: true, default: null })
  surahNumber!: number | null;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: QuestionType.name,
    required: true,
    index: true,
  })
  questionType!: string;

  @Prop({ type: localizedTextField, required: true })
  text!: {
    ar: string;
    en: string;
  };

  @Prop({
    type: [localizedTextField],
    required: false,
    default: undefined,
  })
  options?: Array<{
    ar: string;
    en: string;
  }>;

  @Prop({ type: Number, required: false, enum: [0, 1, 2, 3] })
  correctAnswerIndex?: 0 | 1 | 2 | 3;

  @Prop({ type: [Number], required: false, default: undefined })
  correctAnswerIndices?: number[];

  @Prop({ type: Boolean, required: false })
  correctBoolean?: boolean;
}

export type QuestionDocument = Question & Document;
export const QuestionSchema = SchemaFactory.createForClass(Question);

QuestionSchema.pre<QuestionDocument>('validate', function preValidateShape() {
  const doc = this as unknown as Question;

  switch (doc.format) {
    case 'yes_no': {
      if (typeof doc.correctBoolean !== 'boolean') {
        throw new Error('Yes/No questions require correctBoolean');
      }
      if (doc.options && doc.options.length > 0) {
        throw new Error('Yes/No questions must not include options');
      }
      if (doc.correctAnswerIndex !== undefined) {
        throw new Error('Yes/No questions must not include correctAnswerIndex');
      }
      if (doc.correctAnswerIndices && doc.correctAnswerIndices.length > 0) {
        throw new Error('Yes/No questions must not include correctAnswerIndices');
      }
      return;
    }
    case 'single_choice': {
      const singleOptionsLength = Array.isArray(doc.options) ? doc.options.length : 0;
      if (singleOptionsLength < 2 || singleOptionsLength > 4) {
        throw new Error('Single-choice questions require between 2 and 4 options');
      }
      const singleIndex = doc.correctAnswerIndex as number | undefined;
      if (
        singleIndex === undefined ||
        !Number.isInteger(singleIndex) ||
        singleIndex < 0 ||
        singleIndex >= singleOptionsLength
      ) {
        throw new Error('Single-choice correctAnswerIndex is out of range');
      }
      if (doc.correctAnswerIndices && doc.correctAnswerIndices.length > 0) {
        throw new Error('Single-choice questions must not include correctAnswerIndices');
      }
      if (doc.correctBoolean !== undefined) {
        throw new Error('Single-choice questions must not include correctBoolean');
      }
      return;
    }
    case 'multi_choice': {
      const optionsLength = Array.isArray(doc.options) ? doc.options.length : 0;
      if (optionsLength < 2 || optionsLength > 6) {
        throw new Error('Multi-choice questions require between 2 and 6 options');
      }
      const indices = doc.correctAnswerIndices ?? [];
      if (indices.length < 2) {
        throw new Error('Multi-choice questions require at least two correct answers');
      }
      const unique = new Set(indices);
      if (unique.size !== indices.length) {
        throw new Error('Multi-choice correctAnswerIndices must be unique');
      }
      if (indices.some((index) => index < 0 || index >= optionsLength || !Number.isInteger(index))) {
        throw new Error('Multi-choice correctAnswerIndices contain out-of-range values');
      }
      if (doc.correctAnswerIndex !== undefined) {
        throw new Error('Multi-choice questions must not include correctAnswerIndex');
      }
      if (doc.correctBoolean !== undefined) {
        throw new Error('Multi-choice questions must not include correctBoolean');
      }
      return;
    }
    default:
      throw new Error(`Unknown question format: ${String(doc.format)}`);
  }
});

QuestionSchema.index({
  isDeleted: 1,
  questionType: 1,
  format: 1,
  level: 1,
  part: 1,
  hizb: 1,
  quarter: 1,
  surahNumber: 1,
});
