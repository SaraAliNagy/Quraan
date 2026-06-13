import { Prop, Schema } from '@nestjs/mongoose';
import { IBaseDocument } from '../interfaces/base.interface';

/**
 * BaseSchema
 *
 * The foundational Mongoose schema that every entity schema extends.
 *
 * ARCHITECTURAL DECISION — Why no `extends Document`:
 * In NestJS + Mongoose, the @Schema() class defines the SHAPE of data.
 * Mongoose adds the Document behavior (save, remove, populate, etc.)
 * when you call SchemaFactory.createForClass(). Extending Document here
 * would double up on Mongoose internals and cause type conflicts
 * when composing `Model<YourEntityDocument>`.
 *
 * The correct pattern:
 * ```typescript
 * @Schema()
 * export class User extends BaseSchema {
 *   @Prop({ required: true, unique: true })
 *   username: string;
 * }
 *
 * export type UserDocument = User & Document;
 * export const UserSchema = SchemaFactory.createForClass(User);
 * ```
 *
 * SCHEMA OPTIONS:
 * - `timestamps: false` — we manage createdAt/modifiedAt manually for full control.
 *   Mongoose's built-in timestamps use `updatedAt` (not `modifiedAt`) and don't let
 *   us set who made the change. Manual control = consistent naming + audit fields.
 *
 * - `toJSON/toObject` transforms — normalize MongoDB's `_id` to `id` and strip `__v`.
 *   This means any time you serialize a document (API response, logging, etc.),
 *   the output is clean and consistent without manual mapping.
 *
 * SOFT DELETE:
 * - `isDeleted` (boolean) — the queryable flag. Indexed. Every find query should
 *   filter on this. Consider adding a Mongoose middleware to auto-filter in Step 3.
 * - `deletedAt` (Date) — audit trail: when was it deleted?
 * - `deletedBy` (string) — accountability: who deleted it?
 *
 * INDEX STRATEGY:
 * - `status` is indexed — it's in virtually every query filter
 * - `isDeleted` is indexed — same reason, every query filters on this
 * - Compound indexes (e.g., { isDeleted: 1, status: 1 }) should be added
 *   at the entity level based on actual query patterns
 */
@Schema({
  timestamps: false,
  toJSON: {
    virtuals: true,
    transform: (_doc: any, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform: (_doc: any, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class BaseSchema implements Omit<IBaseDocument, 'id'> {
  @Prop({
    type: String,
    default: 'active',
    index: true,
  })
  status!: string;

  @Prop({
    type: Boolean,
    default: false,
    index: true,
  })
  isDeleted!: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date;

  @Prop({ type: String, default: null })
  deletedBy?: string;

  @Prop({ type: String, required: true })
  createdBy!: string;

  @Prop({ type: String, required: true })
  modifiedBy!: string;

  @Prop({ type: Date, default: Date.now })
  createdAt!: Date;

  @Prop({ type: Date, default: Date.now })
  modifiedAt!: Date;
}
