import {
  partnerDashboardSchema,
  partnerProfileSchema,
  partnerReportSchema,
  reportQuerySchema,
  updatePartnerProfileSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class PartnerDashboardDto extends createZodDto(partnerDashboardSchema) {}
export class PartnerReportDto extends createZodDto(partnerReportSchema) {}
export class PartnerReportQueryDto extends createZodDto(reportQuerySchema) {}
export class PartnerOwnProfileDto extends createZodDto(partnerProfileSchema) {}
export class UpdatePartnerProfileDto extends createZodDto(updatePartnerProfileSchema) {}
