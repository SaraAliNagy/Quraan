import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';
import { AuditLogEntry } from './interfaces/audit-log.interface';
import { RequestContextService } from '@/common/context/request-context.service';

/**
 * AuditLogService
 *
 * Provides methods to create audit log entries and query audit history.
 *
 * TWO WAYS THIS SERVICE IS USED:
 *
 * 1. EXPLICIT LOGGING (from your service layer):
 *    Call `auditLogService.log()` directly when you need rich audit data
 *    (changes diff, entity snapshot). This is the primary approach.
 *
 *    ```typescript
 *    // In OrdersService.update():
 *    const before = await this.orderModel.findById(id).lean();
 *    const after = await this.orderModel.findByIdAndUpdate(id, dto, { new: true }).lean();
 *    await this.auditLogService.log({
 *      entityType: 'Order',
 *      entityId: id,
 *      action: AuditAction.UPDATE,
 *      changes: this.auditLogService.calculateChanges(before, after),
 *    });
 *    ```
 *
 * 2. AUTOMATIC LOGGING (from the AuditInterceptor in Step 6):
 *    The interceptor calls `log()` for every mutating request (POST, PUT,
 *    PATCH, DELETE) that wasn't already logged by the service. This is
 *    the safety net — it guarantees coverage even when developers forget.
 *
 * FAIL-SAFE DESIGN:
 * The `log()` method NEVER throws. If audit logging fails (DB down, invalid
 * data), it logs the error and returns null. This prevents audit failures
 * from breaking the actual business operation. The user's request succeeds
 * even if the audit write fails.
 *
 * WHY THIS MATTERS: Imagine a payment going through but the response
 * failing because the audit log insert threw. That would be catastrophic.
 * Audit logging is important but never more important than the operation itself.
 */
@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  /**
   * Create an audit log entry.
   *
   * Automatically enriches the entry with:
   * - `performedBy` from RequestContext (if not explicitly provided)
   * - `requestId` from RequestContext (always)
   *
   * Marks the request as audit-logged so the interceptor can skip its own entry.
   */
  async log(entry: AuditLogEntry): Promise<AuditLogDocument | null> {
    const context = RequestContextService.get();

    try {
      const auditLog = await this.auditLogModel.create({
        entityType: entry.entityType,
        entityId: entry.entityId,
        action: entry.action,
        performedBy: entry.performedBy || context?.userId || undefined,
        performedAt: new Date(),
        requestId: context?.requestId || undefined,
        changes: entry.changes || null,
        snapshot: entry.snapshot ? this.sanitize(entry.snapshot) : null,
        metadata: entry.metadata || {},
      });

      // Signal to the interceptor that this request was already audit-logged
      RequestContextService.markAuditLogged();

      return auditLog;
    } catch (error: any) {
      // NEVER throw from audit logging — the business operation must not fail
      // because of an audit write failure
      this.logger.error(
        `Failed to create audit log: ${error.message} [${context?.requestId}]`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * Calculate the diff between two object states.
   *
   * Returns a map of changed fields with their before/after values,
   * or null if nothing changed.
   *
   * USAGE:
   * ```typescript
   * const before = await this.model.findById(id).lean();
   * const updated = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
   * const changes = this.auditLogService.calculateChanges(before, updated);
   * // changes = { status: { from: 'active', to: 'suspended' } }
   * ```
   *
   * IGNORED FIELDS:
   * Fields that change on every update (timestamps, version keys) are
   * excluded to keep the diff meaningful.
   */
  calculateChanges(
    before: Record<string, any>,
    after: Record<string, any>,
  ): Record<string, { from: any; to: any }> | null {
    const changes: Record<string, { from: any; to: any }> = {};
    const allKeys = new Set([
      ...Object.keys(before || {}),
      ...Object.keys(after || {}),
    ]);

    const ignoredFields = new Set([
      '_id', 'id', '__v',
      'createdAt', 'modifiedAt', 'modifiedBy',
      'updatedAt', 'updatedBy',
    ]);

    for (const key of allKeys) {
      if (ignoredFields.has(key)) continue;

      const fromValue = before?.[key];
      const toValue = after?.[key];

      if (!this.isEqual(fromValue, toValue)) {
        changes[key] = { from: fromValue, to: toValue };
      }
    }

    return Object.keys(changes).length > 0 ? changes : null;
  }

  /**
   * Get the audit history for a specific entity.
   *
   * Returns entries sorted by most recent first.
   */
  async getEntityHistory(
    entityType: string,
    entityId: string,
    options?: { limit?: number; skip?: number },
  ): Promise<AuditLogDocument[]> {
    return this.auditLogModel
      .find({ entityType, entityId })
      .sort({ performedAt: -1 })
      .skip(options?.skip || 0)
      .limit(options?.limit || 50)
      .exec();
  }

  /**
   * Get all actions performed by a specific user.
   */
  async getUserActions(
    userId: string,
    options?: { limit?: number; skip?: number },
  ): Promise<AuditLogDocument[]> {
    return this.auditLogModel
      .find({ performedBy: userId })
      .sort({ performedAt: -1 })
      .skip(options?.skip || 0)
      .limit(options?.limit || 50)
      .exec();
  }

  /**
   * Get all audit entries for a specific request (by correlation ID).
   *
   * Useful for debugging: "what did this single API call do?"
   */
  async getRequestAuditTrail(requestId: string): Promise<AuditLogDocument[]> {
    return this.auditLogModel
      .find({ requestId })
      .sort({ performedAt: 1 }) // Chronological order for a single request
      .exec();
  }

  // ── Private Helpers ──────────────────────────────────────────────

  /**
   * Deep equality check for change detection.
   *
   * Handles: primitives, dates, ObjectIds, arrays, nested objects.
   * Uses JSON serialization as a pragmatic fallback — not the fastest
   * approach, but reliable and sufficient for audit diff purposes.
   */
  private isEqual(a: any, b: any): boolean {
    if (a === b) return true;
    if (a == null && b == null) return true;
    if (a == null || b == null) return false;

    // Handle dates
    if (a instanceof Date && b instanceof Date) {
      return a.getTime() === b.getTime();
    }

    // Handle ObjectId (has a toString method)
    if (a?.toString && b?.toString && typeof a !== 'object' === false) {
      if (a.constructor?.name === 'ObjectId' || b.constructor?.name === 'ObjectId') {
        return a.toString() === b.toString();
      }
    }

    // Fallback: JSON comparison
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch {
      return false;
    }
  }

  /**
   * Sanitize an object for safe storage in MongoDB.
   *
   * Handles:
   * - Circular references (Mongoose documents often have these)
   * - Mongoose internal properties ($__, _doc, __v)
   * - MongoDB-specific objects (ClientSession, MongoClient)
   * - Date and ObjectId serialization
   *
   * WHY THIS EXISTS:
   * When you pass a Mongoose document as a `snapshot`, it contains internal
   * references that can't be serialized (and would bloat the audit log).
   * This method produces a clean plain object safe for storage.
   */
  private sanitize(obj: any): any {
    if (obj == null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return obj;

    // Handle Mongoose documents — convert to plain object first
    if (typeof obj.toObject === 'function') {
      return this.sanitize(obj.toObject());
    }

    // Handle ObjectId
    if (obj.constructor?.name === 'ObjectId') {
      return obj.toString();
    }

    const seen = new WeakSet();

    const clean = (value: any): any => {
      if (value == null || typeof value !== 'object') return value;
      if (value instanceof Date) return value;
      if (value.constructor?.name === 'ObjectId') return value.toString();

      // Circular reference protection
      if (seen.has(value)) return '[Circular]';
      seen.add(value);

      // Skip MongoDB internal objects
      const skipTypes = ['ClientSession', 'MongoClient', 'ServerSessionPool', 'Connection'];
      if (skipTypes.includes(value.constructor?.name)) {
        return `[${value.constructor.name}]`;
      }

      // Handle arrays
      if (Array.isArray(value)) return value.map(clean);

      // Handle plain objects
      const result: Record<string, any> = {};
      for (const key of Object.keys(value)) {
        if (key.startsWith('$') || key === '_doc' || key === '__v') continue;
        result[key] = clean(value[key]);
      }
      return result;
    };

    return clean(obj);
  }
}
