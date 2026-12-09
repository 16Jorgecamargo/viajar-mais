import type { PaymentMethod, PaymentStatus, PaymentType } from "@viajar/contracts";

export interface AdminTransactionListParams {
  type?: PaymentType;
  status?: PaymentStatus;
  method?: PaymentMethod;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export const adminTransactionKeys = {
  all: ["admin-transactions"] as const,
  lists: () => [...adminTransactionKeys.all, "list"] as const,
  list: (params: AdminTransactionListParams) => [...adminTransactionKeys.lists(), params] as const,
};
