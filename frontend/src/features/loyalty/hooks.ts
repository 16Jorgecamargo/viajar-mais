"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationKeys } from "@/features/notifications/keys";
import { useSessionStore } from "@/stores/session";
import * as loyaltyApi from "./api";
import { loyaltyKeys, type LoyaltyTransactionParams } from "./keys";

function useAuthenticated() {
  return useSessionStore((state) => state.status === "authenticated");
}

export function useLoyaltyAccountQuery() {
  const authenticated = useAuthenticated();
  return useQuery({ queryKey: loyaltyKeys.account(), queryFn: loyaltyApi.fetchLoyaltyAccount, enabled: authenticated });
}

export function useLoyaltyTransactionsQuery(params: LoyaltyTransactionParams) {
  const authenticated = useAuthenticated();
  return useQuery({
    queryKey: loyaltyKeys.transactions(params),
    queryFn: () => loyaltyApi.listLoyaltyTransactions(params),
    enabled: authenticated,
    placeholderData: keepPreviousData,
  });
}

export function useBenefitsQuery() {
  const authenticated = useAuthenticated();
  return useQuery({ queryKey: loyaltyKeys.benefits(), queryFn: loyaltyApi.listBenefits, enabled: authenticated });
}

export function useMyCouponsQuery() {
  const authenticated = useAuthenticated();
  return useQuery({ queryKey: loyaltyKeys.coupons(), queryFn: loyaltyApi.listMyCoupons, enabled: authenticated });
}

export function useRedeemBenefitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: loyaltyApi.redeemBenefit,
    onSuccess: (result) => {
      queryClient.setQueryData(loyaltyKeys.account(), result.account);
      void queryClient.invalidateQueries({ queryKey: loyaltyKeys.all });
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
    meta: { silentError: true },
  });
}
