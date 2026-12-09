import { adminListingQuerySchema, adminListingSchema, paginatedSchema, searchQuerySchema, searchResultSchema } from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class SearchQueryDto extends createZodDto(searchQuerySchema) {}
export class SearchResultDto extends createZodDto(searchResultSchema) {}
export class AdminListingQueryDto extends createZodDto(adminListingQuerySchema) {}
export class AdminListingPageDto extends createZodDto(paginatedSchema(adminListingSchema)) {}
