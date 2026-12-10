import {
  benefitInputSchema,
  benefitListQuerySchema,
  benefitSchema,
  benefitUpdateSchema,
  couponAnalyticsQuerySchema,
  couponAnalyticsSchema,
  couponInputSchema,
  couponListQuerySchema,
  couponSchema,
  couponUpdateSchema,
  loyaltyAccountSchema,
  loyaltyTransactionListQuerySchema,
  loyaltyTransactionSchema,
  paginatedSchema,
  redeemBenefitResultSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class LoyaltyAccountDto extends createZodDto(loyaltyAccountSchema) {}
export class LoyaltyTransactionPageDto extends createZodDto(paginatedSchema(loyaltyTransactionSchema)) {}
export class LoyaltyTransactionListQueryDto extends createZodDto(loyaltyTransactionListQuerySchema) {}
export class BenefitDto extends createZodDto(benefitSchema) {}
export class BenefitListDto extends createZodDto(z.array(benefitSchema)) {}
export class BenefitPageDto extends createZodDto(paginatedSchema(benefitSchema)) {}
export class BenefitListQueryDto extends createZodDto(benefitListQuerySchema) {}
export class BenefitInputDto extends createZodDto(benefitInputSchema) {}
export class BenefitUpdateDto extends createZodDto(benefitUpdateSchema) {}
export class CouponDto extends createZodDto(couponSchema) {}
export class CouponListDto extends createZodDto(z.array(couponSchema)) {}
export class CouponPageDto extends createZodDto(paginatedSchema(couponSchema)) {}
export class CouponListQueryDto extends createZodDto(couponListQuerySchema) {}
export class CouponInputDto extends createZodDto(couponInputSchema) {}
export class CouponUpdateDto extends createZodDto(couponUpdateSchema) {}
export class RedeemBenefitResultDto extends createZodDto(redeemBenefitResultSchema) {}
export class CouponAnalyticsDto extends createZodDto(couponAnalyticsSchema) {}
export class CouponAnalyticsQueryDto extends createZodDto(couponAnalyticsQuerySchema) {}
