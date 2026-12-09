import { z } from 'zod';
import { centsSchema, idSchema, isoDateTimeSchema } from './common';
import { discountTypes, loyaltyTiers, loyaltyTransactionTypes } from './enums';

export const loyaltyTierThresholds = { semente: 0, pinhao: 500, araucaria: 1500 } as const;

export const loyaltyAccountSchema = z.object({
  balance: z.number().int().min(0),
  lifetimePoints: z.number().int().min(0),
  tier: z.enum(loyaltyTiers),
  nextTier: z.enum(loyaltyTiers).nullable(),
  pointsToNextTier: z.number().int().min(0).nullable(),
  progressPercent: z.number().int().min(0).max(100),
});
export type LoyaltyAccountView = z.infer<typeof loyaltyAccountSchema>;

export const loyaltyTransactionSchema = z.object({
  id: idSchema,
  type: z.enum(loyaltyTransactionTypes),
  points: z.number().int(),
  description: z.string(),
  reservationCode: z.string().nullable(),
  benefitName: z.string().nullable(),
  couponCode: z.string().nullable(),
  createdAt: z.string(),
});
export type LoyaltyTransactionView = z.infer<typeof loyaltyTransactionSchema>;

export const loyaltyTransactionListQuerySchema = z.object({
  type: z.enum(loyaltyTransactionTypes).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type LoyaltyTransactionListQuery = z.infer<typeof loyaltyTransactionListQuerySchema>;

export const benefitSchema = z.object({
  id: idSchema,
  name: z.string(),
  description: z.string(),
  costPoints: z.number().int(),
  discountType: z.enum(discountTypes),
  discountValue: z.number().int(),
  active: z.boolean(),
});
export type BenefitView = z.infer<typeof benefitSchema>;

const percentLimit = (value: { discountType?: string; discountValue?: number }) =>
  value.discountType !== 'percent' || value.discountValue === undefined || value.discountValue <= 100;

export const benefitInputSchema = z
  .object({
    name: z.string().trim().min(3).max(120),
    description: z.string().trim().min(3).max(300),
    costPoints: z.number().int().min(1).max(1_000_000),
    discountType: z.enum(discountTypes),
    discountValue: z.number().int().min(1).max(100_000_000),
    active: z.boolean().default(true),
  })
  .refine(percentLimit, { message: 'Desconto percentual vai até 100%', path: ['discountValue'] });
export type BenefitInput = z.infer<typeof benefitInputSchema>;

export const benefitUpdateSchema = z
  .object({
    name: z.string().trim().min(3).max(120),
    description: z.string().trim().min(3).max(300),
    costPoints: z.number().int().min(1).max(1_000_000),
    discountType: z.enum(discountTypes),
    discountValue: z.number().int().min(1).max(100_000_000),
    active: z.boolean(),
  })
  .partial()
  .refine(percentLimit, { message: 'Desconto percentual vai até 100%', path: ['discountValue'] });
export type BenefitUpdateInput = z.infer<typeof benefitUpdateSchema>;

export const benefitListQuerySchema = z.object({
  active: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type BenefitListQuery = z.infer<typeof benefitListQuerySchema>;

export const couponSchema = z.object({
  id: idSchema,
  code: z.string(),
  description: z.string(),
  discountType: z.enum(discountTypes),
  discountValue: z.number().int(),
  minTotalCents: centsSchema,
  validFrom: z.string().nullable(),
  validUntil: z.string().nullable(),
  maxUses: z.number().int().nullable(),
  usedCount: z.number().int(),
  userId: idSchema.nullable(),
  active: z.boolean(),
  createdAt: z.string(),
});
export type CouponView = z.infer<typeof couponSchema>;

const couponFields = {
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,40}$/, 'Use de 3 a 40 letras, números ou hífens'),
  description: z.string().trim().min(3).max(200),
  discountType: z.enum(discountTypes),
  discountValue: z.number().int().min(1).max(100_000_000),
  minTotalCents: centsSchema,
  validFrom: isoDateTimeSchema.nullable(),
  validUntil: isoDateTimeSchema.nullable(),
  maxUses: z.number().int().min(1).max(1_000_000).nullable(),
  active: z.boolean(),
};

const couponPeriod = (value: { validFrom?: string | null; validUntil?: string | null }) =>
  !value.validFrom || !value.validUntil || value.validUntil > value.validFrom;

export const couponInputSchema = z
  .object({
    ...couponFields,
    minTotalCents: centsSchema.default(0),
    validFrom: isoDateTimeSchema.nullable().default(null),
    validUntil: isoDateTimeSchema.nullable().default(null),
    maxUses: z.number().int().min(1).max(1_000_000).nullable().default(null),
    active: z.boolean().default(true),
  })
  .refine(percentLimit, { message: 'Desconto percentual vai até 100%', path: ['discountValue'] })
  .refine(couponPeriod, { message: 'O fim da validade precisa ser depois do início', path: ['validUntil'] });
export type CouponInput = z.infer<typeof couponInputSchema>;

export const couponUpdateSchema = z
  .object(couponFields)
  .partial()
  .refine(percentLimit, { message: 'Desconto percentual vai até 100%', path: ['discountValue'] })
  .refine(couponPeriod, { message: 'O fim da validade precisa ser depois do início', path: ['validUntil'] });
export type CouponUpdateInput = z.infer<typeof couponUpdateSchema>;

export const couponListQuerySchema = z.object({
  active: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  code: z.string().trim().toUpperCase().max(40).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type CouponListQuery = z.infer<typeof couponListQuerySchema>;

export const redeemBenefitResultSchema = z.object({
  coupon: couponSchema,
  account: loyaltyAccountSchema,
  transaction: loyaltyTransactionSchema,
});
export type RedeemBenefitResult = z.infer<typeof redeemBenefitResultSchema>;
