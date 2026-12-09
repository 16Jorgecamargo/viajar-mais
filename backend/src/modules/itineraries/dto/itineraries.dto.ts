import {
  createItineraryItemSchema,
  createItinerarySchema,
  itineraryDayParamsSchema,
  itineraryDaySchema,
  itineraryItemParamsSchema,
  itineraryItemSchema,
  itineraryListItemSchema,
  itineraryListQuerySchema,
  itinerarySchema,
  itinerarySummarySchema,
  paginatedSchema,
  publicItineraryListItemSchema,
  publicItinerarySchema,
  reorderItineraryItemsSchema,
  updateItineraryDaySchema,
  updateItineraryItemSchema,
  updateItinerarySchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class CreateItineraryDto extends createZodDto(createItinerarySchema) {}
export class UpdateItineraryDto extends createZodDto(updateItinerarySchema) {}
export class ItineraryDto extends createZodDto(itinerarySchema) {}
export class ItineraryPageDto extends createZodDto(paginatedSchema(itineraryListItemSchema)) {}
export class PublicItineraryDto extends createZodDto(publicItinerarySchema) {}
export class PublicItineraryPageDto extends createZodDto(paginatedSchema(publicItineraryListItemSchema)) {}
export class ItineraryListQueryDto extends createZodDto(itineraryListQuerySchema) {}
export class ItineraryDayDto extends createZodDto(itineraryDaySchema) {}
export class UpdateItineraryDayDto extends createZodDto(updateItineraryDaySchema) {}
export class ItineraryItemDto extends createZodDto(itineraryItemSchema) {}
export class ItineraryItemListDto extends createZodDto(z.object({ data: z.array(itineraryItemSchema) })) {}
export class CreateItineraryItemDto extends createZodDto(createItineraryItemSchema) {}
export class UpdateItineraryItemDto extends createZodDto(updateItineraryItemSchema) {}
export class ReorderItineraryItemsDto extends createZodDto(reorderItineraryItemsSchema) {}
export class ItinerarySummaryDto extends createZodDto(itinerarySummarySchema) {}
export class ItineraryDayParamsDto extends createZodDto(itineraryDayParamsSchema) {}
export class ItineraryItemParamsDto extends createZodDto(itineraryItemParamsSchema) {}
