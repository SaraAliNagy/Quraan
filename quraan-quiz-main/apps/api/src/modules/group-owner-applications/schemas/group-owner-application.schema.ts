import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { BaseSchema } from '@/common';

export const GROUP_OWNER_APPLICATION_STATUSES = [
  'pending',
  'approved',
  'rejected',
] as const;
export type GroupOwnerApplicationStatus =
  (typeof GROUP_OWNER_APPLICATION_STATUSES)[number];

@Schema({
  collection: 'group_owner_applications',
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
export class GroupOwnerApplication extends BaseSchema {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  user!: MongooseSchema.Types.ObjectId;

  @Prop({ type: String, default: null })
  message!: string | null;

  @Prop({
    type: String,
    enum: GROUP_OWNER_APPLICATION_STATUSES,
    required: true,
    default: 'pending',
    index: true,
  })
  applicationStatus!: GroupOwnerApplicationStatus;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    default: null,
  })
  reviewedBy!: MongooseSchema.Types.ObjectId | null;

  @Prop({ type: String, default: null })
  reviewNote!: string | null;

  @Prop({ type: Date, default: null })
  reviewedAt!: Date | null;
}

export type GroupOwnerApplicationDocument = GroupOwnerApplication & Document;
export const GroupOwnerApplicationSchema = SchemaFactory.createForClass(
  GroupOwnerApplication,
);

// At most one pending application per user.
GroupOwnerApplicationSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: { applicationStatus: 'pending', isDeleted: false },
  },
);
GroupOwnerApplicationSchema.index({ applicationStatus: 1, createdAt: -1 });
