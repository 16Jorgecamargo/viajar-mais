import type { BenefitInput, BenefitUpdateInput, BenefitView, CouponAnalytics, Paginated } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminBenefitListParams, CouponAnalyticsPeriod } from "./keys";

export async function listBenefits(params: AdminBenefitListParams): Promise<Paginated<BenefitView>> {
  const { data } = await http.get<Paginated<BenefitView>>("/admin/benefits", {
    params: { page: params.page, pageSize: params.pageSize, ...(params.active ? { active: params.active } : {}) },
  });
  return data;
}

export async function createBenefit(input: BenefitInput): Promise<BenefitView> {
  const { data } = await http.post<BenefitView>("/admin/benefits", input);
  return data;
}

export async function updateBenefit(id: string, input: BenefitUpdateInput): Promise<BenefitView> {
  const { data } = await http.patch<BenefitView>(`/admin/benefits/${id}`, input);
  return data;
}


export async function getCouponAnalytics(period: CouponAnalyticsPeriod): Promise<CouponAnalytics> {
  const { data } = await http.get<CouponAnalytics>("/admin/coupons/analytics", {
    params: { ...(period.from ? { from: period.from } : {}), ...(period.to ? { to: period.to } : {}) },
  });
  return data;
}
