import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

/**
 * AuditLog Schema
 *
 * Records every significant action in the system for accountability,
 * debugging, and compliance.
 *
 * DESIGN DECISIONS:
 *
 * 1. NOT EXTENDING BaseSchema:
 *    Audit logs are append-only records — they're never updated, never
 *    soft-deleted, and don't have a "status." BaseSchema's fields
 *    (status, isDeleted, modifiedBy, etc.) don't apply here. The audit
 *    log IS the audit trail — it doesn't need its own audit trail.
 *
 * 2. `entityType` IS A PLAIN STRING (not an enum):
 *    The template doesn't know your project's entities. Each module
 *    provides its own entity type string when logging. No schema-level
 *    restriction means no schema migration when you add a new module.
 *
 * 3. `requestId` IS A TOP-LEVEL INDEXED FIELD:
 *    When debugging, you'll often query "show me everything that happened
 *    in this request." This needs to be a direct indexed field, not buried
 *    inside a `metadata` object (MongoDB can't efficiently index mixed-type
 *    nested fields).
 *
 * 4. `performedBy` IS A STRING (not ObjectId):
 *    The user ID might come from different collections (User, Admin,
 *    ServiceAccount) or from an external auth system (string ID, not
 *    ObjectId). A string is the most flexible choice for a template.
 *
 * 5. `changes` AND `snapshot` USE Mixed TYPE:
 *    These hold arbitrary data structures that vary by entity. Mongoose's
 *    Mixed type accepts any shape. The trade-off is no schema validation
 *    on these fields — but audit data validation happens at the service
 *    level, not the schema level.
 *
 * 6. COLLECTION NAME IS EXPLICIT (`'audit_logs'`):
 *    Mongoose would default to `'auditlogs'` (lowercase, no separator).
 *    Explicit naming ensures consistency and readability in MongoDB.
 *
 * INDEX STRATEGY:
 * Indexes are designed for the four most common audit queries:
 * - "What happened to this entity?" → (entityType, entityId, performedAt)
 * - "What did this user do?" → (performedBy, performedAt)
 * - "What happened in this request?" → (requestId)
 * - "What happened recently?" → (performedAt)
 */
@Schema({
  timestamps: false,
  collection: 'audit_logs',
  toJSON: {
    virtuals: true,
    transform: (_doc: any, ret: any) => {
      ret.id = ret._id?.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform: (_doc: any, ret: any) => {
      ret.id = ret._id?.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class AuditLog {
  // ── Core Fields (What happened to what?) ─────────────────────────

  @Prop({ type: String, required: true, index: true })
  entityType!: string;

  @Prop({ type: String, required: true, index: true })
  entityId!: string;

  @Prop({ type: String, required: true, index: true })
  action!: string;

  // ── Who & When ───────────────────────────────────────────────────

  @Prop({ type: String, default: null, index: true })
  performedBy!: string;

  @Prop({ type: Date, required: true, default: Date.now, index: true })
  performedAt!: Date;

  // ── Traceability ─────────────────────────────────────────────────

  @Prop({ type: String, default: null, index: true })
  requestId!: string;

  // ── Change Detail ────────────────────────────────────────────────

  @Prop({ type: MongooseSchema.Types.Mixed, default: null })
  changes!: Record<string, { from: any; to: any }> | null;

  @Prop({ type: MongooseSchema.Types.Mixed, default: null })
  snapshot!: Record<string, any> | null;

  // ── Additional Context ───────────────────────────────────────────

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  metadata!: Record<string, any>;
}

export type AuditLogDocument = AuditLog & Document;
export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);

// ── Compound Indexes ─────────────────────────────────────────────────
// These optimize the most common query patterns.

/** "What happened to this entity?" — entity detail page, entity history */
AuditLogSchema.index({ entityType: 1, entityId: 1, performedAt: -1 });

/** "What did this user do?" — user activity log, admin investigation */
AuditLogSchema.index({ performedBy: 1, performedAt: -1 });

/** "Show me everything by action type" — filter by CREATE, UPDATE, etc. */
AuditLogSchema.index({ action: 1, performedAt: -1 });
