import type { LoyaltyTransactionType } from "@viajar/contracts";

export interface LoyaltyTransactionParams {
  type?: LoyaltyTransactionType;
  page: number;
  pageSize: number;
}

export const loyaltyKeys = {
  all: ["loyalty"] as const,
  account: () => [...loyaltyKeys.all, "account"] as const,
  transactions: (params: LoyaltyTransactionParams) => [...loyaltyKeys.all, "transactions", params] as const,
  benefits: () => [...loyaltyKeys.all, "benefits"] as const,
  coupons: () => [...loyaltyKeys.all, "coupons"] as const,
};
