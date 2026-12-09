import {
  accommodationDetailSchema,
  accommodationInputSchema,
  accommodationListQuerySchema,
  accommodationPageSchema,
  availabilityCalendarSchema,
  availabilityQuerySchema,
  availabilityRangeResultSchema,
  availabilityRangeUpdateSchema,
  calendarRangeQuerySchema,
  listingStatusFilterSchema,
  partnerAccommodationPageSchema,
  partnerAccommodationSchema,
  partnerUnitListSchema,
  partnerUnitSchema,
  setAmenitiesSchema,
  stayQuerySchema,
  unitInputSchema,
  updateAccommodationSchema,
  updateUnitSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class AccommodationListQueryDto extends createZodDto(accommodationListQuerySchema) {}
export class AccommodationPageDto extends createZodDto(accommodationPageSchema) {}
export class AccommodationDetailDto extends createZodDto(accommodationDetailSchema) {}
export class StayQueryDto extends createZodDto(stayQuerySchema) {}
export class AvailabilityQueryDto extends createZodDto(availabilityQuerySchema) {}
export class CalendarRangeQueryDto extends createZodDto(calendarRangeQuerySchema) {}
export class AvailabilityCalendarDto extends createZodDto(availabilityCalendarSchema) {}
export class AccommodationInputDto extends createZodDto(accommodationInputSchema) {}
export class UpdateAccommodationDto extends createZodDto(updateAccommodationSchema) {}
export class SetAmenitiesDto extends createZodDto(setAmenitiesSchema) {}
export class PartnerAccommodationDto extends createZodDto(partnerAccommodationSchema) {}
export class PartnerAccommodationPageDto extends createZodDto(partnerAccommodationPageSchema) {}
export class ListingStatusFilterDto extends createZodDto(listingStatusFilterSchema) {}
export class UnitInputDto extends createZodDto(unitInputSchema) {}
export class UpdateUnitDto extends createZodDto(updateUnitSchema) {}
export class PartnerUnitDto extends createZodDto(partnerUnitSchema) {}
export class PartnerUnitListDto extends createZodDto(partnerUnitListSchema) {}
export class AvailabilityRangeUpdateDto extends createZodDto(availabilityRangeUpdateSchema) {}
export class AvailabilityRangeResultDto extends createZodDto(availabilityRangeResultSchema) {}
