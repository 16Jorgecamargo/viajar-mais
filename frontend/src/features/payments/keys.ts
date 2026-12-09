import type { PaymentStatus, PaymentType } from "@viajar/contracts";

export interface PaymentListParams {
  type?: PaymentType;
  status?: PaymentStatus;
  page: number;
  pageSize: number;
}

export const paymentKeys = {
  all: ["payments"] as const,
  lists: () => [...paymentKeys.all, "list"] as const,
  list: (params: PaymentListParams) => [...paymentKeys.lists(), params] as const,
};
