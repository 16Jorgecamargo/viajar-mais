import type { BenefitView, CouponView, LoyaltyAccountView, LoyaltyTransactionView, Paginated, RedeemBenefitResult } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { LoyaltyTransactionParams } from "./keys";

function asList<T>(data: T[] | { data: T[] }): T[] {
  return Array.isArray(data) ? data : data.data;
}

export async function fetchLoyaltyAccount(): Promise<LoyaltyAccountView> {
  const { data } = await http.get<LoyaltyAccountView>("/loyalty/account");
  return data;
}

export async function listLoyaltyTransactions(params: LoyaltyTransactionParams): Promise<Paginated<LoyaltyTransactionView>> {
  const { data } = await http.get<Paginated<LoyaltyTransactionView>>("/loyalty/transactions", {
    params: { page: params.page, pageSize: params.pageSize, ...(params.type ? { type: params.type } : {}) },
  });
  return data;
}

export async function listBenefits(): Promise<BenefitView[]> {
  const { data } = await http.get<BenefitView[] | { data: BenefitView[] }>("/loyalty/benefits");
  return asList(data);
}

export async function listMyCoupons(): Promise<CouponView[]> {
  const { data } = await http.get<CouponView[] | { data: CouponView[] }>("/loyalty/coupons");
  return asList(data);
}

export async function redeemBenefit(id: string): Promise<RedeemBenefitResult> {
  const { data } = await http.post<RedeemBenefitResult>(`/loyalty/benefits/${encodeURIComponent(id)}/redeem`);
  return data;
}
