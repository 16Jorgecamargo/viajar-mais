export interface AdminBenefitListParams {
  active?: "true" | "false";
  page: number;
  pageSize: number;
}

export const adminLoyaltyKeys = {
  all: ["admin-loyalty"] as const,
  benefits: () => [...adminLoyaltyKeys.all, "benefits"] as const,
  benefitList: (params: AdminBenefitListParams) => [...adminLoyaltyKeys.benefits(), params] as const,
};
