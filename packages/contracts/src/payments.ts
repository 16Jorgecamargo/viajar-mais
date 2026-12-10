import { z } from 'zod';
import { centsSchema, idSchema, isoDateSchema } from './common';
import { cardBrands, paymentMethods, paymentStatuses, paymentTypes } from './enums';

export const paymentTransactionSchema = z.object({
  id: idSchema,
  reservationId: idSchema,
  reservationCode: z.string(),
  type: z.enum(paymentTypes),
  method: z.enum(paymentMethods),
  status: z.enum(paymentStatuses),
  amountCents: centsSchema,
  reference: z.string(),
  cardLastDigits: z.string().nullable(),
  cardBrand: z.enum(cardBrands).nullable(),
  failureReason: z.string().nullable(),
  processedAt: z.string(),
});
export type PaymentTransactionView = z.infer<typeof paymentTransactionSchema>;

export const receiptSchema = z.object({
  id: idSchema,
  number: z.string(),
  reservationCode: z.string(),
  issuedAt: z.string(),
  snapshot: z.record(z.string(), z.unknown()),
});
export type ReceiptView = z.infer<typeof receiptSchema>;

export const paymentListQuerySchema = z.object({
  type: z.enum(paymentTypes).optional(),
  status: z.enum(paymentStatuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});
export type PaymentListQuery = z.infer<typeof paymentListQuerySchema>;

export const adminTransactionListQuerySchema = paymentListQuerySchema.extend({
  method: z.enum(paymentMethods).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type AdminTransactionListQuery = z.infer<typeof adminTransactionListQuerySchema>;

export const adminTransactionSchema = paymentTransactionSchema.extend({
  customer: z.object({ id: idSchema, name: z.string(), email: z.string() }),
});
export type AdminTransaction = z.infer<typeof adminTransactionSchema>;
