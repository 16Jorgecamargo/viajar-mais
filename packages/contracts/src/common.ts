import { z } from 'zod';

export const idSchema = z.uuid();
export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use apenas letras minúsculas, números e hífens');
export const isoDateSchema = z.iso.date({ error: 'Data inválida' });
export const isoDateTimeSchema = z.iso.datetime({ error: 'Data e hora inválidas' });
export const centsSchema = z.number().int().min(0).max(100_000_000);
export const timeOfDaySchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário inválido');
export const ratingSchema = z.number().int().min(1).max(5);
export const shortTextSchema = z.string().trim().min(1).max(160);
export const longTextSchema = z.string().trim().max(5000);

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const paginationMetaSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});
export type PaginationMeta = z.infer<typeof paginationMetaSchema>;

export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({ data: z.array(item), meta: paginationMetaSchema });
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

export const errorCodes = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
  'EMAIL_IN_USE',
  'INVALID_CREDENTIALS',
  'ACCOUNT_SUSPENDED',
  'INVALID_TOKEN',
  'PARTNER_NOT_APPROVED',
  'PARTNER_ALREADY_APPLIED',
  'LISTING_NOT_EDITABLE',
  'RESERVATION_UNAVAILABLE',
  'RESERVATION_INVALID_STATE',
  'RESERVATION_EXPIRED',
  'CAPACITY_EXCEEDED',
  'INVALID_DATE_RANGE',
  'PAYMENT_DECLINED',
  'REVIEW_NOT_ALLOWED',
  'REVIEW_ALREADY_EXISTS',
  'COUPON_INVALID',
  'INSUFFICIENT_POINTS',
  'UPLOAD_INVALID',
  'OWN_LISTING',
  'EMAIL_NOT_VERIFIED',
  'CARD_INVALID',
  'MAIL_DISABLED',
] as const;
export type ErrorCode = (typeof errorCodes)[number];

export const messageResponseSchema = z.object({ message: z.string() });
export type MessageResponse = z.infer<typeof messageResponseSchema>;
