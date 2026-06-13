import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

/**
 * Session Schema
 *
 * Represents an active authenticated session. Each login creates a session,
 * each refresh rotates the token within the session, and logout/logoutAll
 * revokes sessions.
 *
 * WHY "SESSION" NOT "REFRESH TOKEN":
 * A refresh token is an implementation detail. A session is the concept.
 * By modeling it as a session, we naturally get:
 * - Token invalidation (revoke the session → token is useless)
 * - "Logout from all devices" (revoke all sessions for a user)
 * - Session metadata (IP, user agent, last active time)
 * - Session listing ("where am I logged in?")
 *
 * TOKEN SECURITY:
 * - `tokenHash`: SHA-256 hash of the refresh token. We NEVER store the
 *   raw token. If the database is compromised, the attacker can't use
 *   the hashes to generate valid refresh requests.
 * - On refresh, the old session's token is rotated (new hash), preventing
 *   replay of the previous refresh token.
 *
 * SESSION METADATA:
 * - `ipAddress` and `userAgent`: captured at login time for security
 *   auditing and "active sessions" UI. Optional because not all clients
 *   provide this info.
 * - `lastActiveAt`: updated on each token refresh. Useful for detecting
 *   stale sessions and for "last seen" features.
 *
 * CLEANUP STRATEGY:
 * The `expiresAt` field has a TTL index — MongoDB automatically deletes
 * expired sessions. This means zero maintenance for session cleanup.
 * The TTL is set to 0 seconds, meaning MongoDB deletes documents when
 * `expiresAt` is in the past (checked approximately every 60 seconds).
 */
@Schema({
  timestamps: false,
  toJSON: {
    virtuals: true,
    transform: (_doc: any, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      delete ret.tokenHash; // Never expose token hash
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform: (_doc: any, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      delete ret.tokenHash;
      return ret;
    },
  },
})
export class Session {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId!: string;

  @Prop({
    type: String,
    required: true,
    index: true,
  })
  tokenHash!: string;

  @Prop({
    type: Boolean,
    default: false,
  })
  isRevoked!: boolean;

  @Prop({
    type: Date,
    required: true,
    index: { expires: 0 }, // TTL index — MongoDB auto-deletes when expiresAt is past
  })
  expiresAt!: Date;

  // ── Session Metadata ─────────────────────────────────────────────

  @Prop({ type: String, default: null })
  ipAddress?: string;

  @Prop({ type: String, default: null })
  userAgent?: string;

  @Prop({ type: Date, default: Date.now })
  lastActiveAt!: Date;

  @Prop({ type: Date, default: Date.now })
  createdAt!: Date;
}

export type SessionDocument = Session & Document;
export const SessionSchema = SchemaFactory.createForClass(Session);
