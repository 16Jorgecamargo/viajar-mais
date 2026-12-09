"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/stores/session";
import * as paymentsApi from "./api";
import { paymentKeys, type PaymentListParams } from "./keys";

export function usePaymentsQuery(params: PaymentListParams) {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: paymentKeys.list(params),
    queryFn: () => paymentsApi.listPayments(params),
    enabled: authenticated,
    placeholderData: keepPreviousData,
  });
}
