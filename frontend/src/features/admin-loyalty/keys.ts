export interface AdminBenefitListParams {
  active?: "true" | "false";
  page: number;
  pageSize: number;
}

export interface CouponAnalyticsPeriod {
  from?: string;
  to?: string;
}

export const adminLoyaltyKeys = {
  all: ["admin-loyalty"] as const,
  benefits: () => [...adminLoyaltyKeys.all, "benefits"] as const,
  benefitList: (params: AdminBenefitListParams) => [...adminLoyaltyKeys.benefits(), params] as const,
  couponAnalytics: () => [...adminLoyaltyKeys.all, "coupon-analytics"] as const,
  couponAnalyticsPeriod: (period: CouponAnalyticsPeriod) => [...adminLoyaltyKeys.couponAnalytics(), period] as const,
};
