"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listAdminTransactions } from "./api";
import { adminTransactionKeys, type AdminTransactionListParams } from "./keys";

export function useAdminTransactionsQuery(params: AdminTransactionListParams) {
  return useQuery({ queryKey: adminTransactionKeys.list(params), queryFn: () => listAdminTransactions(params), placeholderData: keepPreviousData });
}
