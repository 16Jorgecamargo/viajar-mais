import { z } from 'zod';
import {
  amenitySchema,
  categoryRefSchema,
  destinationRefSchema,
  photoSchema,
  ratingSummarySchema,
  regionRefSchema,
  toQueryList,
} from './catalog';
import { centsSchema, idSchema, isoDateSchema, slugSchema, timeOfDaySchema } from './common';
import { cancellationPolicies, listingStatuses, searchSorts } from './enums';

export const MAX_STAY_NIGHTS = 30;
export const MAX_CALENDAR_DAYS = 366;

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

const optionalCents = z.coerce.number().int().min(0).max(100_000_000).optional();

export const accommodationListQuerySchema = z
  .object({
    destination: slugSchema.optional(),
    region: z.string().trim().max(40).optional(),
    q: z.string().trim().max(120).optional(),
    category: slugSchema.optional(),
    minPrice: optionalCents,
    maxPrice: optionalCents,
    minRating: z.coerce.number().min(0).max(5).optional(),
    guests: z.coerce.number().int().min(1).max(30).optional(),
    amenities: z.preprocess(toQueryList, z.array(slugSchema).max(20).optional()),
    checkIn: isoDateSchema.optional(),
    checkOut: isoDateSchema.optional(),
    sort: z.enum(searchSorts).default('relevance'),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
  })
  .superRefine((value, context) => {
    if (Boolean(value.checkIn) !== Boolean(value.checkOut)) {
      context.addIssue({ code: 'custom', message: 'Informe a entrada e a saída', path: ['checkOut'] });
    }
    if (value.checkIn && value.checkOut) {
      const nights = daysBetween(value.checkIn, value.checkOut);
      if (nights < 1) {
        context.addIssue({ code: 'custom', message: 'A saída precisa ser depois da entrada', path: ['checkOut'] });
      } else if (nights > MAX_STAY_NIGHTS) {
        context.addIssue({ code: 'custom', message: `A estadia pode ter no máximo ${MAX_STAY_NIGHTS} noites`, path: ['checkOut'] });
      }
    }
    if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
      context.addIssue({ code: 'custom', message: 'O preço mínimo precisa ser menor que o máximo', path: ['maxPrice'] });
    }
  });
export type AccommodationListQuery = z.infer<typeof accommodationListQuerySchema>;

export const accommodationCardSchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  coverPhoto: photoSchema.nullable(),
  destination: destinationRefSchema,
  region: regionRefSchema,
  category: categoryRefSchema,
  ratingAvg: z.number(),
  ratingCount: z.number().int(),
  fromPriceCents: z.number().int().nullable(),
  stayNights: z.number().int().nullable(),
  amenities: z.array(amenitySchema),
});
export type AccommodationCard = z.infer<typeof accommodationCardSchema>;

export const accommodationPageSchema = z.object({
  data: z.array(accommodationCardSchema),
  meta: z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  }),
});
export type AccommodationPage = z.infer<typeof accommodationPageSchema>;

export const stayQuerySchema = z
  .object({
    checkIn: isoDateSchema.optional(),
    checkOut: isoDateSchema.optional(),
    guests: z.coerce.number().int().min(1).max(30).optional(),
  })
  .superRefine((value, context) => {
    if (Boolean(value.checkIn) !== Boolean(value.checkOut)) {
      context.addIssue({ code: 'custom', message: 'Informe a entrada e a saída', path: ['checkOut'] });
      return;
    }
    if (value.checkIn && value.checkOut) {
      const nights = daysBetween(value.checkIn, value.checkOut);
      if (nights < 1) {
        context.addIssue({ code: 'custom', message: 'A saída precisa ser depois da entrada', path: ['checkOut'] });
      } else if (nights > MAX_STAY_NIGHTS) {
        context.addIssue({ code: 'custom', message: `A estadia pode ter no máximo ${MAX_STAY_NIGHTS} noites`, path: ['checkOut'] });
      }
    }
  });
export type StayQuery = z.infer<typeof stayQuerySchema>;

export const unitStaySchema = z.object({
  available: z.boolean(),
  nights: z.number().int(),
  availableUnits: z.number().int(),
  totalCents: z.number().int().nullable(),
  fitsGuests: z.boolean(),
});
export type UnitStay = z.infer<typeof unitStaySchema>;

export const publicUnitSchema = z.object({
  id: idSchema,
  name: z.string(),
  description: z.string().nullable(),
  capacity: z.number().int(),
  bedSetup: z.string().nullable(),
  basePriceCents: z.number().int(),
  stay: unitStaySchema.nullable(),
});
export type PublicUnit = z.infer<typeof publicUnitSchema>;

export const accommodationDetailSchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  address: z.string(),
  houseRules: z.string().nullable(),
  checkInTime: z.string(),
  checkOutTime: z.string(),
  cancellationPolicy: z.enum(cancellationPolicies),
  destination: destinationRefSchema,
  region: regionRefSchema,
  category: categoryRefSchema,
  partner: z.object({ id: idSchema, tradeName: z.string() }),
  photos: z.array(photoSchema),
  amenities: z.array(amenitySchema),
  units: z.array(publicUnitSchema),
  rating: ratingSummarySchema,
  bookingCount: z.number().int(),
  fromPriceCents: z.number().int().nullable(),
});
export type AccommodationDetail = z.infer<typeof accommodationDetailSchema>;

export const availabilityQuerySchema = z
  .object({
    unitId: idSchema,
    from: isoDateSchema,
    to: isoDateSchema,
  })
  .superRefine((value, context) => {
    const days = daysBetween(value.from, value.to);
    if (days < 0) {
      context.addIssue({ code: 'custom', message: 'O fim precisa ser depois do início', path: ['to'] });
    } else if (days + 1 > MAX_CALENDAR_DAYS) {
      context.addIssue({ code: 'custom', message: `O intervalo pode ter no máximo ${MAX_CALENDAR_DAYS} dias`, path: ['to'] });
    }
  });
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;

export const calendarRangeQuerySchema = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema,
  })
  .superRefine((value, context) => {
    const days = daysBetween(value.from, value.to);
    if (days < 0) {
      context.addIssue({ code: 'custom', message: 'O fim precisa ser depois do início', path: ['to'] });
    } else if (days + 1 > MAX_CALENDAR_DAYS) {
      context.addIssue({ code: 'custom', message: `O intervalo pode ter no máximo ${MAX_CALENDAR_DAYS} dias`, path: ['to'] });
    }
  });
export type CalendarRangeQuery = z.infer<typeof calendarRangeQuerySchema>;

export const availabilityDaySchema = z.object({
  date: z.string(),
  availableUnits: z.number().int(),
  totalUnits: z.number().int(),
  reservedUnits: z.number().int(),
  priceCents: z.number().int(),
  customPrice: z.boolean(),
  closed: z.boolean(),
});
export type AvailabilityDay = z.infer<typeof availabilityDaySchema>;

export const availabilityCalendarSchema = z.object({
  unitId: idSchema,
  from: z.string(),
  to: z.string(),
  days: z.array(availabilityDaySchema),
});
export type AvailabilityCalendar = z.infer<typeof availabilityCalendarSchema>;

export const accommodationInputSchema = z.object({
  destinationId: idSchema,
  categoryId: idSchema,
  name: z.string().trim().min(3, 'Informe o nome do estabelecimento').max(120),
  summary: z.string().trim().min(10, 'Escreva um resumo com pelo menos 10 caracteres').max(300),
  description: z.string().trim().min(30, 'Descreva o estabelecimento com pelo menos 30 caracteres').max(5000),
  address: z.string().trim().min(5, 'Informe o endereço').max(200),
  houseRules: z.string().trim().max(3000).nullable().optional(),
  checkInTime: timeOfDaySchema.default('14:00'),
  checkOutTime: timeOfDaySchema.default('11:00'),
  cancellationPolicy: z.enum(cancellationPolicies).default('moderate'),
  amenityIds: z.array(idSchema).max(60).optional(),
});
export type AccommodationInput = z.infer<typeof accommodationInputSchema>;

export const updateAccommodationSchema = z
  .object({
    destinationId: idSchema,
    categoryId: idSchema,
    name: z.string().trim().min(3, 'Informe o nome do estabelecimento').max(120),
    summary: z.string().trim().min(10, 'Escreva um resumo com pelo menos 10 caracteres').max(300),
    description: z.string().trim().min(30, 'Descreva o estabelecimento com pelo menos 30 caracteres').max(5000),
    address: z.string().trim().min(5, 'Informe o endereço').max(200),
    houseRules: z.string().trim().max(3000).nullable(),
    checkInTime: timeOfDaySchema,
    checkOutTime: timeOfDaySchema,
    cancellationPolicy: z.enum(cancellationPolicies),
  })
  .partial();
export type UpdateAccommodationInput = z.infer<typeof updateAccommodationSchema>;

export const setAmenitiesSchema = z.object({
  amenityIds: z.array(idSchema).max(60),
});
export type SetAmenitiesInput = z.infer<typeof setAmenitiesSchema>;

export const unitInputSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da acomodação').max(120),
  description: z.string().trim().max(2000).nullable().optional(),
  capacity: z.number().int().min(1, 'A capacidade mínima é 1 hóspede').max(30),
  bedSetup: z.string().trim().max(160).nullable().optional(),
  basePriceCents: centsSchema,
  quantity: z.number().int().min(1, 'Informe pelo menos 1 unidade').max(500),
  active: z.boolean().default(true),
});
export type UnitInput = z.infer<typeof unitInputSchema>;

export const updateUnitSchema = z
  .object({
    name: z.string().trim().min(2, 'Informe o nome da acomodação').max(120),
    description: z.string().trim().max(2000).nullable(),
    capacity: z.number().int().min(1, 'A capacidade mínima é 1 hóspede').max(30),
    bedSetup: z.string().trim().max(160).nullable(),
    basePriceCents: centsSchema,
    quantity: z.number().int().min(1, 'Informe pelo menos 1 unidade').max(500),
    active: z.boolean(),
  })
  .partial();
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;

export const partnerUnitSchema = z.object({
  id: idSchema,
  accommodationId: idSchema,
  name: z.string(),
  description: z.string().nullable(),
  capacity: z.number().int(),
  bedSetup: z.string().nullable(),
  basePriceCents: z.number().int(),
  quantity: z.number().int(),
  active: z.boolean(),
});
export type PartnerUnit = z.infer<typeof partnerUnitSchema>;

export const partnerUnitListSchema = z.object({ data: z.array(partnerUnitSchema) });
export type PartnerUnitList = z.infer<typeof partnerUnitListSchema>;

export const availabilityRangeUpdateSchema = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema,
    priceCents: centsSchema.nullable().optional(),
    closed: z.boolean().optional(),
  })
  .superRefine((value, context) => {
    const days = daysBetween(value.from, value.to);
    if (days < 0) {
      context.addIssue({ code: 'custom', message: 'O fim precisa ser depois do início', path: ['to'] });
    } else if (days + 1 > MAX_CALENDAR_DAYS) {
      context.addIssue({ code: 'custom', message: `O intervalo pode ter no máximo ${MAX_CALENDAR_DAYS} dias`, path: ['to'] });
    }
    if (value.priceCents === undefined && value.closed === undefined) {
      context.addIssue({ code: 'custom', message: 'Informe o preço ou o bloqueio do período', path: ['priceCents'] });
    }
  });
export type AvailabilityRangeUpdate = z.infer<typeof availabilityRangeUpdateSchema>;

export const availabilityRangeResultSchema = z.object({
  unitId: idSchema,
  from: z.string(),
  to: z.string(),
  updatedDays: z.number().int(),
});
export type AvailabilityRangeResult = z.infer<typeof availabilityRangeResultSchema>;

export const partnerAccommodationSummarySchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  status: z.enum(listingStatuses),
  rejectionReason: z.string().nullable(),
  coverPhoto: photoSchema.nullable(),
  destination: destinationRefSchema,
  category: categoryRefSchema,
  minPriceCents: z.number().int().nullable(),
  unitCount: z.number().int(),
  ratingAvg: z.number(),
  ratingCount: z.number().int(),
  updatedAt: z.string(),
});
export type PartnerAccommodationSummary = z.infer<typeof partnerAccommodationSummarySchema>;

export const partnerAccommodationPageSchema = z.object({
  data: z.array(partnerAccommodationSummarySchema),
  meta: accommodationPageSchema.shape.meta,
});
export type PartnerAccommodationPage = z.infer<typeof partnerAccommodationPageSchema>;

export const partnerAccommodationSchema = z.object({
  id: idSchema,
  partnerId: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  address: z.string(),
  houseRules: z.string().nullable(),
  checkInTime: z.string(),
  checkOutTime: z.string(),
  cancellationPolicy: z.enum(cancellationPolicies),
  status: z.enum(listingStatuses),
  rejectionReason: z.string().nullable(),
  destination: destinationRefSchema,
  region: regionRefSchema,
  category: categoryRefSchema,
  photos: z.array(photoSchema),
  amenities: z.array(amenitySchema),
  units: z.array(partnerUnitSchema),
  minPriceCents: z.number().int().nullable(),
  ratingAvg: z.number(),
  ratingCount: z.number().int(),
  bookingCount: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PartnerAccommodation = z.infer<typeof partnerAccommodationSchema>;
