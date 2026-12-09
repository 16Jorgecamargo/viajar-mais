import { z } from 'zod';
import { idSchema, paginatedSchema } from './common';
import { phoneSchema } from './auth';
import { partnerKinds, partnerStatuses } from './enums';

function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

function allSameDigits(digits: string): boolean {
  return /^(\d)\1+$/.test(digits);
}

export function isValidCpf(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 11 || allSameDigits(digits)) return false;
  const numbers = digits.split('').map(Number);
  const checkDigit = (length: number) => {
    const sum = numbers.slice(0, length).reduce((total, digit, index) => total + digit * (length + 1 - index), 0);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return checkDigit(9) === numbers[9] && checkDigit(10) === numbers[10];
}

export function isValidCnpj(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 14 || allSameDigits(digits)) return false;
  const numbers = digits.split('').map(Number);
  const checkDigit = (length: number) => {
    const weights = length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((total, weight, index) => total + weight * numbers[index], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return checkDigit(12) === numbers[12] && checkDigit(13) === numbers[13];
}

export const partnerDocumentSchema = z
  .string()
  .trim()
  .transform(onlyDigits)
  .refine((digits) => isValidCpf(digits) || isValidCnpj(digits), { message: 'Informe um CPF ou CNPJ válido' });

export const partnerApplicationSchema = z.object({
  kind: z.enum(partnerKinds, { error: 'Escolha o tipo de parceria' }),
  tradeName: z.string().trim().min(2, 'Informe o nome comercial').max(120),
  document: partnerDocumentSchema,
  phone: phoneSchema,
  description: z.string().trim().min(20, 'Conte um pouco mais sobre o seu negócio').max(2000),
});
export type PartnerApplicationInput = z.infer<typeof partnerApplicationSchema>;

export const partnerProfileSchema = z.object({
  id: idSchema,
  userId: idSchema,
  kind: z.enum(partnerKinds),
  tradeName: z.string(),
  document: z.string(),
  phone: z.string(),
  description: z.string(),
  status: z.enum(partnerStatuses),
  reviewedAt: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  createdAt: z.string(),
});
export type PartnerProfile = z.infer<typeof partnerProfileSchema>;

export const myPartnerResponseSchema = z.object({ partner: partnerProfileSchema.nullable() });
export type MyPartnerResponse = z.infer<typeof myPartnerResponseSchema>;

export const adminPartnerSchema = partnerProfileSchema.extend({
  applicant: z.object({ id: idSchema, name: z.string(), email: z.string() }),
});
export type AdminPartner = z.infer<typeof adminPartnerSchema>;

export const partnerStatusCountsSchema = z.object({
  pending: z.number().int(),
  approved: z.number().int(),
  rejected: z.number().int(),
  suspended: z.number().int(),
});
export type PartnerStatusCounts = z.infer<typeof partnerStatusCountsSchema>;

export const adminPartnerPageSchema = paginatedSchema(adminPartnerSchema).extend({
  counts: partnerStatusCountsSchema,
});
export type AdminPartnerPage = z.infer<typeof adminPartnerPageSchema>;

export const adminPartnerListQuerySchema = z.object({
  status: z.enum(partnerStatuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});
export type AdminPartnerListQuery = z.infer<typeof adminPartnerListQuerySchema>;

export const rejectPartnerSchema = z.object({
  reason: z.string().trim().min(5, 'Explique o motivo da recusa').max(500),
});
export type RejectPartnerInput = z.infer<typeof rejectPartnerSchema>;
