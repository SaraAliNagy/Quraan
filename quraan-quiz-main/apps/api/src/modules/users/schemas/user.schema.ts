import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { BaseSchema } from '@/common';

@Schema({ _id: false })
export class UserAddress {
  @Prop({ type: String, trim: true, default: null })
  city?: string | null;

  @Prop({ type: String, trim: true, default: null })
  district?: string | null;

  @Prop({ type: String, trim: true, default: null })
  street?: string | null;

  @Prop({ type: String, trim: true, default: null })
  building?: string | null;

  @Prop({ type: String, trim: true, default: null })
  floor?: string | null;

  @Prop({ type: String, trim: true, default: null })
  apartment?: string | null;

  @Prop({ type: String, trim: true, default: null })
  landmark?: string | null;
}

const UserAddressSchema = SchemaFactory.createForClass(UserAddress);

@Schema({
  timestamps: false,
  toJSON: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      delete ret.password;
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      delete ret.password;
      return ret;
    },
  },
})
export class User extends BaseSchema {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({
    type: String,
    default: null,
    match: /^\+[1-9]\d{7,14}$/,
  })
  phone!: string | null;

  @Prop({
    type: String,
    trim: true,
    lowercase: true,
    required: true,
  })
  email!: string;

  @Prop({ type: String, required: true, select: false })
  password!: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Role',
    required: true,
    index: true,
  })
  role!: unknown;

  @Prop({ type: UserAddressSchema, default: null })
  address!: UserAddress | null;

  @Prop({ type: Boolean, default: true, index: true })
  isActive!: boolean;

  @Prop({ type: String, default: null, select: false })
  googleId!: string | null;

  /** ISO 3166-1 alpha-2 country code derived from phone on registration, or IP geolocation as fallback. */
  @Prop({ type: String, default: null })
  country!: string | null;
}

export type UserDocument = User & Document;
export const UserSchema = SchemaFactory.createForClass(User);

// Partial unique indexes — only enforce uniqueness on active (non-deleted)
// documents where the field is actually a string. Soft-deleted users are
// excluded so their phone/email/googleId can be reused immediately after
// deletion without a uniqueness conflict.
UserSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' }, isDeleted: false } },
);
UserSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' }, isDeleted: false } },
);
UserSchema.index(
  { googleId: 1 },
  { unique: true, partialFilterExpression: { googleId: { $type: 'string' }, isDeleted: false } },
);
