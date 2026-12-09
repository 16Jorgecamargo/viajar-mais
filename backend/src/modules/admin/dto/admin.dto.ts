import {
  adminDashboardSchema,
  adminUserListQuerySchema,
  adminUserSchema,
  auditLogQuerySchema,
  auditLogSchema,
  financialReportSchema,
  paginatedSchema,
  reportQuerySchema,
  reservationReportSchema,
  updateUserRolesSchema,
  updateUserStatusSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class AdminDashboardDto extends createZodDto(adminDashboardSchema) {}
export class AdminUserListQueryDto extends createZodDto(adminUserListQuerySchema) {}
export class AdminUserDto extends createZodDto(adminUserSchema) {}
export class AdminUserPageDto extends createZodDto(paginatedSchema(adminUserSchema)) {}
export class UpdateUserStatusDto extends createZodDto(updateUserStatusSchema) {}
export class UpdateUserRolesDto extends createZodDto(updateUserRolesSchema) {}
export class ReportQueryDto extends createZodDto(reportQuerySchema) {}
export class ReservationReportDto extends createZodDto(reservationReportSchema) {}
export class FinancialReportDto extends createZodDto(financialReportSchema) {}
export class AuditLogQueryDto extends createZodDto(auditLogQuerySchema) {}
export class AuditLogPageDto extends createZodDto(paginatedSchema(auditLogSchema)) {}
