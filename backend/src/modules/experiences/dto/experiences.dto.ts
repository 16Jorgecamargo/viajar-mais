import {
  adminExperienceSchema,
  bulkSessionsResultSchema,
  bulkSessionsSchema,
  createSessionSchema,
  experienceDetailSchema,
  experienceInputSchema,
  experienceListQuerySchema,
  experiencePageSchema,
  partnerExperiencePageSchema,
  partnerExperienceSchema,
  partnerSessionListSchema,
  partnerSessionSchema,
  sessionParticipantsSchema,
  sessionRangeQuerySchema,
  updateExperienceSchema,
  updateSessionSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class ExperienceListQueryDto extends createZodDto(experienceListQuerySchema) {}
export class ExperiencePageDto extends createZodDto(experiencePageSchema) {}
export class ExperienceDetailDto extends createZodDto(experienceDetailSchema) {}
export class ExperienceInputDto extends createZodDto(experienceInputSchema) {}
export class UpdateExperienceDto extends createZodDto(updateExperienceSchema) {}
export class AdminExperienceDto extends createZodDto(adminExperienceSchema) {}
export class PartnerExperienceDto extends createZodDto(partnerExperienceSchema) {}
export class PartnerExperiencePageDto extends createZodDto(partnerExperiencePageSchema) {}
export class PartnerSessionDto extends createZodDto(partnerSessionSchema) {}
export class PartnerSessionListDto extends createZodDto(partnerSessionListSchema) {}
export class SessionRangeQueryDto extends createZodDto(sessionRangeQuerySchema) {}
export class CreateSessionDto extends createZodDto(createSessionSchema) {}
export class BulkSessionsDto extends createZodDto(bulkSessionsSchema) {}
export class BulkSessionsResultDto extends createZodDto(bulkSessionsResultSchema) {}
export class UpdateSessionDto extends createZodDto(updateSessionSchema) {}
export class SessionParticipantsDto extends createZodDto(sessionParticipantsSchema) {}
