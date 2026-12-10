import { z } from 'zod';
import { centsSchema, idSchema, isoDateSchema } from './common';
import { cardDetailsSchema } from './cards';
import { paymentTransactionSchema, receiptSchema } from './payments';
import { cancellationPolicies, paymentMethods, reservationKinds, reservationStatuses, reviewStatuses } from './enums';

export const lodgingSelectionSchema = z
  .object({
    kind: z.literal('lodging'),
    unitId: idSchema,
    checkIn: isoDateSchema,
    checkOut: isoDateSchema,
    guests: z.coerce.number().int().min(1).max(30),
    quantity: z.coerce.number().int().min(1).max(10).default(1),
  })
  .refine((value) => value.checkOut > value.checkIn, {
    message: 'A saída precisa ser depois da entrada',
    path: ['checkOut'],
  });

export const experienceSelectionSchema = z.object({
  kind: z.literal('experience'),
  sessionId: idSchema,
  participants: z.coerce.number().int().min(1).max(50),
});

export const reservationSelectionSchema = z.discriminatedUnion('kind', [
  lodgingSelectionSchema,
  experienceSelectionSchema,
]);
export type ReservationSelection = z.infer<typeof reservationSelectionSchema>;

export const quoteRequestSchema = z.object({
  selection: reservationSelectionSchema,
  couponCode: z.string().trim().toUpperCase().max(40).optional(),
});
export type QuoteRequest = z.infer<typeof quoteRequestSchema>;

export const quoteLineSchema = z.object({
  label: z.string(),
  quantity: z.number().int(),
  unitPriceCents: centsSchema,
  totalCents: centsSchema,
});

export const quoteResponseSchema = z.object({
  kind: z.enum(reservationKinds),
  available: z.boolean(),
  nights: z.number().int().nullable(),
  lines: z.array(quoteLineSchema),
  subtotalCents: centsSchema,
  discountCents: centsSchema,
  totalCents: centsSchema,
  cancellationPolicy: z.enum(cancellationPolicies),
  couponApplied: z.string().nullable(),
  couponError: z.string().nullable(),
});
export type QuoteResponse = z.infer<typeof quoteResponseSchema>;

export const createReservationSchema = quoteRequestSchema.extend({
  idempotencyKey: z.uuid(),
});
export type CreateReservationInput = z.infer<typeof createReservationSchema>;

export const changeReservationSchema = z.object({
  selection: reservationSelectionSchema,
});
export type ChangeReservationInput = z.infer<typeof changeReservationSchema>;

export const cancelReservationSchema = z.object({
  reason: z.string().trim().min(3, 'Conte o motivo do cancelamento').max(500),
});
export type CancelReservationInput = z.infer<typeof cancelReservationSchema>;

export const reservationListQuerySchema = z.object({
  status: z.enum(reservationStatuses).optional(),
  kind: z.enum(reservationKinds).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});
export type ReservationListQuery = z.infer<typeof reservationListQuerySchema>;

export const payReservationSchema = z
  .object({
    method: z.enum(paymentMethods),
    card: cardDetailsSchema.optional(),
    savedCardId: idSchema.optional(),
    saveCard: z.boolean().default(false),
    nickname: z.string().trim().min(1).max(40).nullable().default(null),
  })
  .refine((value) => value.method !== 'demo_card' || Boolean(value.card) !== Boolean(value.savedCardId), {
    message: 'Informe os dados do cartão ou escolha um cartão salvo',
    path: ['card'],
  })
  .refine((value) => value.method === 'demo_card' || (!value.card && !value.savedCardId), {
    message: 'Dados de cartão só valem para pagamento com cartão',
    path: ['method'],
  });
export type PayReservationInput = z.infer<typeof payReservationSchema>;

export const cancellationPreviewSchema = z.object({
  policy: z.enum(cancellationPolicies),
  paidCents: centsSchema,
  refundCents: centsSchema,
  refundPercent: z.number().int().min(0).max(100),
  explanation: z.string(),
});
export type CancellationPreview = z.infer<typeof cancellationPreviewSchema>;

export const reservationCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^VJ-[A-Z0-9]{6}$/, 'Código de reserva inválido');

export const reservationListingSchema = z.object({
  id: idSchema,
  kind: z.enum(reservationKinds),
  name: z.string(),
  slug: z.string(),
  coverImage: z.string().nullable(),
  destinationName: z.string().nullable(),
  partnerTradeName: z.string().nullable(),
});
export type ReservationListing = z.infer<typeof reservationListingSchema>;

export const reservationCustomerSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
});

export const reservationSummarySchema = z.object({
  id: idSchema,
  code: z.string(),
  kind: z.enum(reservationKinds),
  status: z.enum(reservationStatuses),
  listing: reservationListingSchema,
  checkIn: z.string().nullable(),
  checkOut: z.string().nullable(),
  nights: z.number().int().nullable(),
  guests: z.number().int(),
  startsAt: z.string().nullable(),
  endsAt: z.string().nullable(),
  totalCents: centsSchema,
  expiresAt: z.string().nullable(),
  createdAt: z.string(),
  customer: reservationCustomerSchema.nullable(),
});
export type ReservationSummary = z.infer<typeof reservationSummarySchema>;

export const reservationItemSchema = z.object({
  id: idSchema,
  label: z.string(),
  unitId: idSchema.nullable(),
  sessionId: idSchema.nullable(),
  quantity: z.number().int(),
  unitPriceCents: centsSchema,
  nights: z.number().int().nullable(),
  lineTotalCents: centsSchema,
});
export type ReservationItemView = z.infer<typeof reservationItemSchema>;

export const reservationReviewSummarySchema = z.object({
  id: idSchema,
  rating: z.number().int(),
  title: z.string(),
  comment: z.string(),
  status: z.enum(reviewStatuses),
  createdAt: z.string(),
});

export const reservationActionsSchema = z.object({
  canPay: z.boolean(),
  canCancel: z.boolean(),
  canChange: z.boolean(),
  canReview: z.boolean(),
});
export type ReservationActions = z.infer<typeof reservationActionsSchema>;

export const reservationDetailSchema = reservationSummarySchema.extend({
  subtotalCents: centsSchema,
  discountCents: centsSchema,
  couponCode: z.string().nullable(),
  cancellationPolicy: z.enum(cancellationPolicies),
  cancellationReason: z.string().nullable(),
  refundCents: centsSchema,
  paidCents: centsSchema,
  amountDueCents: centsSchema,
  confirmedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  items: z.array(reservationItemSchema),
  payments: z.array(paymentTransactionSchema),
  receipt: receiptSchema.nullable(),
  review: reservationReviewSummarySchema.nullable(),
  cancellationPreview: cancellationPreviewSchema.nullable(),
  actions: reservationActionsSchema,
});
export type ReservationDetail = z.infer<typeof reservationDetailSchema>;

export const partnerReservationListQuerySchema = z.object({
  status: z.enum(reservationStatuses).optional(),
  listingId: idSchema.optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type PartnerReservationListQuery = z.infer<typeof partnerReservationListQuerySchema>;

export const adminReservationListQuerySchema = z.object({
  status: z.enum(reservationStatuses).optional(),
  kind: z.enum(reservationKinds).optional(),
  code: z.string().trim().toUpperCase().max(12).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type AdminReservationListQuery = z.infer<typeof adminReservationListQuerySchema>;

export const paymentResultSchema = z.object({
  transaction: paymentTransactionSchema,
  reservation: reservationDetailSchema,
});
export type PaymentResult = z.infer<typeof paymentResultSchema>;
