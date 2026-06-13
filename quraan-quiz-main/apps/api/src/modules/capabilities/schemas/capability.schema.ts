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
export class Capability {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: /^(super|[a-z]+(?:-[a-z]+)*(?:\.[a-z]+(?:-[a-z]+)*)+)$/,
    unique: true,
    index: true,
  })
  slug!: string;

  @Prop({ type: String, default: null })
  description!: string | null;

  @Prop({ type: Boolean, default: false })
  removable!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export type CapabilityDocument = Capability & Document;
export const CapabilitySchema = SchemaFactory.createForClass(Capability);
