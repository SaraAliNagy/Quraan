import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { BaseSchema } from '@/common';

export const GROUP_MEMBERSHIP_STATUSES = ['pending', 'active'] as const;
export type GroupMembershipStatus = (typeof GROUP_MEMBERSHIP_STATUSES)[number];

export const GROUP_MEMBERSHIP_ORIGINS = ['owner', 'user', 'invite'] as const;
export type GroupMembershipOrigin = (typeof GROUP_MEMBERSHIP_ORIGINS)[number];

@Schema({
  collection: 'group_memberships',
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
export class GroupMembership extends BaseSchema {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Group',
    required: true,
    index: true,
  })
  group!: MongooseSchema.Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  user!: MongooseSchema.Types.ObjectId;

  /** `pending` = end-user join request awaiting owner approval. `active` = full member. */
  @Prop({
    type: String,
    enum: GROUP_MEMBERSHIP_STATUSES,
    required: true,
    default: 'active',
    index: true,
  })
  membershipStatus!: GroupMembershipStatus;

  /** How the membership originated — owner added directly, or user requested to join. */
  @Prop({ type: String, enum: GROUP_MEMBERSHIP_ORIGINS, required: true })
  requestedBy!: GroupMembershipOrigin;
}

export type GroupMembershipDocument = GroupMembership & Document;
export const GroupMembershipSchema =
  SchemaFactory.createForClass(GroupMembership);

// One live membership per (group, user). Soft-deleted rows are excluded so a
// user can re-join after leaving, mirroring the user-schema partial-unique pattern.
GroupMembershipSchema.index(
  { group: 1, user: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
GroupMembershipSchema.index({ group: 1, membershipStatus: 1, isDeleted: 1 });
GroupMembershipSchema.index({ user: 1, membershipStatus: 1, isDeleted: 1 });
