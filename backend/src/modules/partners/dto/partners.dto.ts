import {
  adminPartnerListQuerySchema,
  adminPartnerPageSchema,
  adminPartnerSchema,
  myPartnerResponseSchema,
  partnerApplicationSchema,
  partnerProfileSchema,
  rejectPartnerSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class PartnerApplicationDto extends createZodDto(partnerApplicationSchema) {}
export class PartnerProfileDto extends createZodDto(partnerProfileSchema) {}
export class MyPartnerResponseDto extends createZodDto(myPartnerResponseSchema) {}
export class AdminPartnerDto extends createZodDto(adminPartnerSchema) {}
export class AdminPartnerPageDto extends createZodDto(adminPartnerPageSchema) {}
export class AdminPartnerListQueryDto extends createZodDto(adminPartnerListQuerySchema) {}
export class RejectPartnerDto extends createZodDto(rejectPartnerSchema) {}
