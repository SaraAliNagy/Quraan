import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditLogService } from './audit-log.service';
import { AuditLog, AuditLogSchema } from './schemas/audit-log.schema';

/**
 * AuditLogModule
 *
 * Provides audit logging capabilities to the entire application.
 *
 * WHY @Global():
 * Audit logging is a cross-cutting concern — every module that mutates
 * data needs access to AuditLogService. Without @Global(), every feature
 * module would need `imports: [AuditLogModule]`, which is boilerplate
 * and easy to forget (and forgetting means no audit trail for that module).
 *
 * USAGE IN OTHER MODULES:
 * Because this module is global, just inject the service directly:
 *
 * ```typescript
 * @Injectable()
 * export class OrdersService {
 *   constructor(private readonly auditLogService: AuditLogService) {}
 *
 *   async create(dto: CreateOrderDto) {
 *     const order = await this.orderModel.create(dto);
 *     await this.auditLogService.log({
 *       entityType: 'Order',
 *       entityId: order.id,
 *       action: AuditAction.CREATE,
 *       snapshot: order.toObject(),
 *     });
 *     return order;
 *   }
 * }
 * ```
 *
 * NO CONTROLLER:
 * Reading audit logs is a project-specific concern (who can see them?
 * filtered by tenant? admin only?). The template provides the write
 * side only. Projects add a controller with appropriate authorization
 * when they need to expose audit data via API.
 */
@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AuditLog.name, schema: AuditLogSchema },
    ]),
  ],
  providers: [AuditLogService],
  exports: [AuditLogService],
})
export class AuditLogModule {}
