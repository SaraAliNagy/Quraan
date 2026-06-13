/**
 * Audit Log Module — Barrel Export
 *
 * EXPLICIT LOGGING (in services):
 * ```typescript
 * import { AuditLogService } from '@/modules/audit-log';
 * import { AuditAction } from '@/common';
 *
 * await this.auditLogService.log({
 *   entityType: 'Order',
 *   entityId: order.id,
 *   action: AuditAction.CREATE,
 *   snapshot: order.toObject(),
 * });
 * ```
 *
 * QUERYING AUDIT HISTORY:
 * ```typescript
 * const history = await this.auditLogService.getEntityHistory('Order', orderId);
 * const userActions = await this.auditLogService.getUserActions(userId);
 * const requestTrail = await this.auditLogService.getRequestAuditTrail(requestId);
 * ```
 */

// Module
export { AuditLogModule } from './audit-log.module';

// Service
export { AuditLogService } from './audit-log.service';

// Interface
export { AuditLogEntry } from './interfaces/audit-log.interface';

// Schema
export { AuditLog, AuditLogDocument, AuditLogSchema } from './schemas/audit-log.schema';
