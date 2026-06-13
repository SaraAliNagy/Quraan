import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { BaseSchema } from '@/common';

@Schema({
  collection: 'groups',
  timestamps: false,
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
export class Group extends BaseSchema {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, default: null })
  description!: string | null;

  /** The Group Owner who created and administers this group. */
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  owner!: MongooseSchema.Types.ObjectId;

  /** Shareable invite code. Anyone with the link can join as an active member. */
  @Prop({ type: String, default: null })
  inviteCode!: string | null;
}

export type GroupDocument = Group & Document;
export const GroupSchema = SchemaFactory.createForClass(Group);

GroupSchema.index({ owner: 1, isDeleted: 1, createdAt: -1 });
// Unique per code, only enforced on documents that actually carry one.
GroupSchema.index(
  { inviteCode: 1 },
  { unique: true, partialFilterExpression: { inviteCode: { $type: 'string' } } },
);
