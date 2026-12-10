import { z } from 'zod';
import { idSchema, isoDateSchema, timeOfDaySchema } from './common';
import { itineraryItemKinds, itineraryVisibilities, reservationKinds, reservationStatuses } from './enums';
import { serviceCardSchema } from './favorites';

export const MAX_ITINERARY_DAYS = 60;

function daysBetween(start: string, end: string): number {
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
}

const itineraryFields = {
  title: z.string().trim().min(2, 'Dê um nome ao roteiro').max(120),
  destinationId: idSchema.nullable().optional(),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  notes: z.string().trim().max(5000).nullable().optional(),
  visibility: z.enum(itineraryVisibilities).default('private'),
};

export const createItinerarySchema = z
  .object(itineraryFields)
  .refine((value) => value.endDate >= value.startDate, {
    message: 'A volta precisa ser no mesmo dia ou depois da ida',
    path: ['endDate'],
  })
  .refine((value) => value.endDate < value.startDate || daysBetween(value.startDate, value.endDate) <= MAX_ITINERARY_DAYS, {
    message: `O roteiro pode ter no máximo ${MAX_ITINERARY_DAYS} dias`,
    path: ['endDate'],
  });
export type CreateItineraryInput = z.infer<typeof createItinerarySchema>;

export const updateItinerarySchema = z
  .object({
    title: itineraryFields.title.optional(),
    destinationId: itineraryFields.destinationId,
    startDate: isoDateSchema.optional(),
    endDate: isoDateSchema.optional(),
    notes: itineraryFields.notes,
    visibility: z.enum(itineraryVisibilities).optional(),
  })
  .refine((value) => (value.startDate === undefined) === (value.endDate === undefined), {
    message: 'Informe a ida e a volta juntas',
    path: ['endDate'],
  })
  .refine((value) => !value.startDate || !value.endDate || value.endDate >= value.startDate, {
    message: 'A volta precisa ser no mesmo dia ou depois da ida',
    path: ['endDate'],
  })
  .refine(
    (value) =>
      !value.startDate || !value.endDate || value.endDate < value.startDate || daysBetween(value.startDate, value.endDate) <= MAX_ITINERARY_DAYS,
    { message: `O roteiro pode ter no máximo ${MAX_ITINERARY_DAYS} dias`, path: ['endDate'] },
  );
export type UpdateItineraryInput = z.infer<typeof updateItinerarySchema>;

export const itineraryReservationSchema = z.object({
  id: idSchema,
  code: z.string(),
  kind: z.enum(reservationKinds),
  status: z.enum(reservationStatuses),
  totalCents: z.number().int(),
  checkIn: z.string().nullable(),
  checkOut: z.string().nullable(),
  listingName: z.string(),
});
export type ItineraryReservation = z.infer<typeof itineraryReservationSchema>;

export const itineraryItemSchema = z.object({
  id: idSchema,
  dayId: idSchema,
  position: z.number().int(),
  kind: z.enum(itineraryItemKinds),
  targetId: idSchema.nullable(),
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
  note: z.string().nullable(),
  target: serviceCardSchema.nullable(),
  reservation: itineraryReservationSchema.nullable(),
});
export type ItineraryItem = z.infer<typeof itineraryItemSchema>;

export const itineraryDaySchema = z.object({
  id: idSchema,
  dayNumber: z.number().int(),
  date: z.string().nullable(),
  title: z.string().nullable(),
  items: z.array(itineraryItemSchema),
});
export type ItineraryDay = z.infer<typeof itineraryDaySchema>;

export const itineraryDestinationSchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  regionCode: z.string(),
});

export const itineraryListItemSchema = z.object({
  id: idSchema,
  title: z.string(),
  slug: z.string(),
  destination: itineraryDestinationSchema.nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  visibility: z.enum(itineraryVisibilities),
  dayCount: z.number().int(),
  itemCount: z.number().int(),
  updatedAt: z.string(),
});
export type ItineraryListItem = z.infer<typeof itineraryListItemSchema>;

export const itinerarySchema = z.object({
  id: idSchema,
  title: z.string(),
  slug: z.string(),
  destination: itineraryDestinationSchema.nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  notes: z.string().nullable(),
  visibility: z.enum(itineraryVisibilities),
  days: z.array(itineraryDaySchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Itinerary = z.infer<typeof itinerarySchema>;

export const publicItinerarySchema = itinerarySchema.extend({
  authorFirstName: z.string(),
});
export type PublicItinerary = z.infer<typeof publicItinerarySchema>;

export const publicItineraryListItemSchema = itineraryListItemSchema.extend({
  authorFirstName: z.string(),
});
export type PublicItineraryListItem = z.infer<typeof publicItineraryListItemSchema>;

export const itineraryListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});
export type ItineraryListQuery = z.infer<typeof itineraryListQuerySchema>;

export const updateItineraryDaySchema = z.object({
  title: z.string().trim().max(120).nullable(),
});
export type UpdateItineraryDayInput = z.infer<typeof updateItineraryDaySchema>;

const timeRangeIsValid = (value: { startTime?: string | null; endTime?: string | null }) =>
  !value.startTime || !value.endTime || value.endTime >= value.startTime;

export const createItineraryItemSchema = z
  .object({
    kind: z.enum(itineraryItemKinds, { error: 'Escolha o tipo da atividade' }),
    targetId: idSchema.nullable().optional(),
    reservationId: idSchema.nullable().optional(),
    startTime: timeOfDaySchema.nullable().optional(),
    endTime: timeOfDaySchema.nullable().optional(),
    note: z.string().trim().max(1000).nullable().optional(),
  })
  .refine((value) => value.kind === 'note' || Boolean(value.targetId), {
    message: 'Escolha a hospedagem ou a experiência',
    path: ['targetId'],
  })
  .refine((value) => value.kind !== 'note' || (!value.targetId && !value.reservationId), {
    message: 'Uma anotação não aponta para um serviço',
    path: ['targetId'],
  })
  .refine((value) => value.kind !== 'note' || Boolean(value.note && value.note.length > 0), {
    message: 'Escreva a anotação',
    path: ['note'],
  })
  .refine(timeRangeIsValid, { message: 'O fim precisa ser depois do início', path: ['endTime'] });
export type CreateItineraryItemInput = z.infer<typeof createItineraryItemSchema>;

export const updateItineraryItemSchema = z
  .object({
    reservationId: idSchema.nullable().optional(),
    startTime: timeOfDaySchema.nullable().optional(),
    endTime: timeOfDaySchema.nullable().optional(),
    note: z.string().trim().max(1000).nullable().optional(),
  })
  .refine(timeRangeIsValid, { message: 'O fim precisa ser depois do início', path: ['endTime'] });
export type UpdateItineraryItemInput = z.infer<typeof updateItineraryItemSchema>;

export const itineraryItemFormSchema = z
  .object({
    isNote: z.boolean(),
    dayId: z.string().min(1, 'Escolha o dia'),
    targetId: z.string().nullable(),
    reservationId: z.string().nullable(),
    startTime: z.union([z.literal(''), timeOfDaySchema]),
    endTime: z.union([z.literal(''), timeOfDaySchema]),
    note: z.string().trim().max(1000, 'Use até 1000 caracteres'),
  })
  .refine((value) => value.isNote || Boolean(value.targetId), {
    message: 'Escolha uma hospedagem ou experiência',
    path: ['targetId'],
  })
  .refine((value) => !value.isNote || value.note.length > 0, { message: 'Escreva a anotação', path: ['note'] })
  .refine(timeRangeIsValid, { message: 'O fim precisa ser depois do início', path: ['endTime'] });
export type ItineraryItemFormValues = z.infer<typeof itineraryItemFormSchema>;

export const reorderItineraryItemsSchema = z.object({
  items: z
    .array(
      z.object({
        id: idSchema,
        dayId: idSchema,
        position: z.number().int().min(0).max(1000),
      }),
    )
    .min(1, 'Informe ao menos uma atividade')
    .max(300)
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length, {
      message: 'Cada atividade só pode aparecer uma vez',
    }),
});
export type ReorderItineraryItemsInput = z.infer<typeof reorderItineraryItemsSchema>;

export const itineraryDayParamsSchema = z.object({ id: idSchema, dayId: idSchema });
export const itineraryItemParamsSchema = z.object({ id: idSchema, dayId: idSchema, itemId: idSchema });

export const itinerarySummarySchema = z.object({
  itineraryId: idSchema,
  title: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  dayCount: z.number().int(),
  counts: z.object({
    items: z.number().int(),
    accommodations: z.number().int(),
    experiences: z.number().int(),
    notes: z.number().int(),
    linkedReservations: z.number().int(),
    unbookedServices: z.number().int(),
  }),
  reservations: z.array(itineraryReservationSchema),
  bookedTotalCents: z.number().int(),
  estimatedUnbookedCents: z.number().int(),
  estimatedTotalCents: z.number().int(),
  days: z.array(
    z.object({
      id: idSchema,
      dayNumber: z.number().int(),
      date: z.string().nullable(),
      title: z.string().nullable(),
      itemCount: z.number().int(),
      accommodations: z.number().int(),
      experiences: z.number().int(),
      notes: z.number().int(),
    }),
  ),
});
export type ItinerarySummary = z.infer<typeof itinerarySummarySchema>;
