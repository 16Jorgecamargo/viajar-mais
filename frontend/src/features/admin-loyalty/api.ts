import type { BenefitInput, BenefitUpdateInput, BenefitView, Paginated } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminBenefitListParams } from "./keys";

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

