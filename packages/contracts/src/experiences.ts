import { z } from 'zod';
import { categoryRefSchema, destinationRefSchema, photoSchema, ratingSummarySchema, regionRefSchema } from './catalog';
import { centsSchema, idSchema, isoDateSchema, isoDateTimeSchema, slugSchema, timeOfDaySchema } from './common';
import { cancellationPolicies, listingStatuses, searchSorts, sessionStatuses } from './enums';
import { daysBetween, MAX_CALENDAR_DAYS } from './lodging';

export const UPCOMING_SESSION_DAYS = 60;
export const MAX_BULK_SESSIONS = 1000;

const optionalCents = z.coerce.number().int().min(0).max(100_000_000).optional();

export const experienceListQuerySchema = z
  .object({
    destination: slugSchema.optional(),
    region: z.string().trim().max(40).optional(),
    q: z.string().trim().max(120).optional(),
    category: slugSchema.optional(),
    minPrice: optionalCents,
    maxPrice: optionalCents,
    minRating: z.coerce.number().min(0).max(5).optional(),
    date: isoDateSchema.optional(),
    participants: z.coerce.number().int().min(1).max(50).optional(),
    sort: z.enum(searchSorts).default('relevance'),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
  })
  .superRefine((value, context) => {
    if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
      context.addIssue({ code: 'custom', message: 'O preço mínimo precisa ser menor que o máximo', path: ['maxPrice'] });
    }
  });
export type ExperienceListQuery = z.infer<typeof experienceListQuerySchema>;

export const experienceCardSchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  coverPhoto: photoSchema.nullable(),
  destination: destinationRefSchema,
  region: regionRefSchema,
  category: categoryRefSchema,
  durationMinutes: z.number().int(),
  pricePerPersonCents: z.number().int(),
  fromPriceCents: z.number().int(),
  maxCapacity: z.number().int(),
  ratingAvg: z.number(),
  ratingCount: z.number().int(),
});
export type ExperienceCard = z.infer<typeof experienceCardSchema>;

const pageMetaSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export const experiencePageSchema = z.object({
  data: z.array(experienceCardSchema),
  meta: pageMetaSchema,
});
export type ExperiencePage = z.infer<typeof experiencePageSchema>;

export const publicSessionSchema = z.object({
  id: idSchema,
  startsAt: z.string(),
  endsAt: z.string(),
  capacity: z.number().int(),
  seatsLeft: z.number().int(),
  priceCents: z.number().int(),
});
export type PublicSession = z.infer<typeof publicSessionSchema>;

export const experienceDetailSchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  meetingPoint: z.string(),
  durationMinutes: z.number().int(),
  pricePerPersonCents: z.number().int(),
  maxCapacity: z.number().int(),
  minAge: z.number().int(),
  included: z.string().nullable(),
  cancellationPolicy: z.enum(cancellationPolicies),
  destination: destinationRefSchema,
  region: regionRefSchema,
  category: categoryRefSchema,
  partner: z.object({ id: idSchema, tradeName: z.string() }),
  photos: z.array(photoSchema),
  rating: ratingSummarySchema,
  bookingCount: z.number().int(),
  sessions: z.array(publicSessionSchema),
});
export type ExperienceDetail = z.infer<typeof experienceDetailSchema>;

const experienceFields = {
  destinationId: idSchema,
  categoryId: idSchema,
  name: z.string().trim().min(3, 'Informe o nome da experiência').max(120),
  summary: z.string().trim().min(10, 'Escreva um resumo com pelo menos 10 caracteres').max(300),
  description: z.string().trim().min(30, 'Descreva a experiência com pelo menos 30 caracteres').max(5000),
  meetingPoint: z.string().trim().min(5, 'Informe o ponto de encontro').max(200),
  durationMinutes: z.number().int().min(15, 'A duração mínima é de 15 minutos').max(24 * 60 * 7),
  pricePerPersonCents: centsSchema,
  maxCapacity: z.number().int().min(1, 'A capacidade mínima é 1 participante').max(500),
  minAge: z.number().int().min(0).max(99),
  included: z.string().trim().max(2000).nullable(),
  cancellationPolicy: z.enum(cancellationPolicies),
};

export const experienceInputSchema = z.object({
  ...experienceFields,
  minAge: experienceFields.minAge.default(0),
  included: experienceFields.included.optional(),
  cancellationPolicy: experienceFields.cancellationPolicy.default('flexible'),
});
export type ExperienceInput = z.infer<typeof experienceInputSchema>;

export const updateExperienceSchema = z.object(experienceFields).partial();
export type UpdateExperienceInput = z.infer<typeof updateExperienceSchema>;

export const partnerSessionSchema = z.object({
  id: idSchema,
  experienceId: idSchema,
  startsAt: z.string(),
  endsAt: z.string(),
  capacity: z.number().int(),
  reservedSeats: z.number().int(),
  seatsLeft: z.number().int(),
  priceCents: z.number().int().nullable(),
  effectivePriceCents: z.number().int(),
  status: z.enum(sessionStatuses),
});
export type PartnerSession = z.infer<typeof partnerSessionSchema>;

export const partnerSessionListSchema = z.object({ data: z.array(partnerSessionSchema) });
export type PartnerSessionList = z.infer<typeof partnerSessionListSchema>;

export const sessionRangeQuerySchema = z
  .object({
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    status: z.enum(sessionStatuses).optional(),
  })
  .superRefine((value, context) => {
    if (value.from && value.to) {
      const days = daysBetween(value.from, value.to);
      if (days < 0) {
        context.addIssue({ code: 'custom', message: 'O fim precisa ser depois do início', path: ['to'] });
      } else if (days + 1 > MAX_CALENDAR_DAYS) {
        context.addIssue({ code: 'custom', message: `O intervalo pode ter no máximo ${MAX_CALENDAR_DAYS} dias`, path: ['to'] });
      }
    }
  });
export type SessionRangeQuery = z.infer<typeof sessionRangeQuerySchema>;

export const createSessionSchema = z.object({
  startsAt: isoDateTimeSchema,
  capacity: z.number().int().min(1).max(500).optional(),
  priceCents: centsSchema.nullable().optional(),
});
export type CreateSessionInput = z.infer<typeof createSessionSchema>;

export const bulkSessionsSchema = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema,
    weekdays: z
      .array(z.number().int().min(0).max(6))
      .min(1, 'Escolha pelo menos um dia da semana')
      .max(7),
    times: z.array(timeOfDaySchema).min(1, 'Informe pelo menos um horário').max(12),
    capacity: z.number().int().min(1).max(500).optional(),
    priceCents: centsSchema.nullable().optional(),
  })
  .superRefine((value, context) => {
    const days = daysBetween(value.from, value.to);
    if (days < 0) {
      context.addIssue({ code: 'custom', message: 'O fim precisa ser depois do início', path: ['to'] });
    } else if (days + 1 > MAX_CALENDAR_DAYS) {
      context.addIssue({ code: 'custom', message: `O intervalo pode ter no máximo ${MAX_CALENDAR_DAYS} dias`, path: ['to'] });
    }
  });
export type BulkSessionsInput = z.infer<typeof bulkSessionsSchema>;

export const bulkSessionsResultSchema = z.object({
  created: z.number().int(),
  skipped: z.number().int(),
});
export type BulkSessionsResult = z.infer<typeof bulkSessionsResultSchema>;

export const updateSessionSchema = z
  .object({
    capacity: z.number().int().min(1).max(500),
    priceCents: centsSchema.nullable(),
  })
  .partial()
  .refine((value) => value.capacity !== undefined || value.priceCents !== undefined, {
    message: 'Informe a capacidade ou o preço da sessão',
    path: ['capacity'],
  });
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;

export const sessionParticipantSchema = z.object({
  reservationId: idSchema,
  reservationCode: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  participants: z.number().int(),
  status: z.string(),
});
export type SessionParticipant = z.infer<typeof sessionParticipantSchema>;

export const sessionParticipantsSchema = z.object({
  session: partnerSessionSchema,
  totalParticipants: z.number().int(),
  data: z.array(sessionParticipantSchema),
});
export type SessionParticipants = z.infer<typeof sessionParticipantsSchema>;

export const partnerExperienceSummarySchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  status: z.enum(listingStatuses),
  rejectionReason: z.string().nullable(),
  coverPhoto: photoSchema.nullable(),
  destination: destinationRefSchema,
  category: categoryRefSchema,
  pricePerPersonCents: z.number().int(),
  upcomingSessions: z.number().int(),
  ratingAvg: z.number(),
  ratingCount: z.number().int(),
  updatedAt: z.string(),
});
export type PartnerExperienceSummary = z.infer<typeof partnerExperienceSummarySchema>;

export const partnerExperiencePageSchema = z.object({
  data: z.array(partnerExperienceSummarySchema),
  meta: pageMetaSchema,
});
export type PartnerExperiencePage = z.infer<typeof partnerExperiencePageSchema>;

export const partnerExperienceSchema = z.object({
  id: idSchema,
  partnerId: idSchema,
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  meetingPoint: z.string(),
  durationMinutes: z.number().int(),
  pricePerPersonCents: z.number().int(),
  maxCapacity: z.number().int(),
  minAge: z.number().int(),
  included: z.string().nullable(),
  cancellationPolicy: z.enum(cancellationPolicies),
  status: z.enum(listingStatuses),
  rejectionReason: z.string().nullable(),
  destination: destinationRefSchema,
  region: regionRefSchema,
  category: categoryRefSchema,
  photos: z.array(photoSchema),
  ratingAvg: z.number(),
  ratingCount: z.number().int(),
  bookingCount: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PartnerExperience = z.infer<typeof partnerExperienceSchema>;

export const adminExperienceSchema = partnerExperienceSchema.extend({
  upcomingSessions: z.array(partnerSessionSchema),
});
export type AdminExperience = z.infer<typeof adminExperienceSchema>;
