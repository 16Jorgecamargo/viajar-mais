"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BenefitInput, BenefitUpdateInput } from "@viajar/contracts";
import * as api from "./api";
import { adminLoyaltyKeys, type AdminBenefitListParams, type CouponAnalyticsPeriod } from "./keys";

export function useAdminBenefitsQuery(params: AdminBenefitListParams) {
  return useQuery({ queryKey: adminLoyaltyKeys.benefitList(params), queryFn: () => api.listBenefits(params), placeholderData: keepPreviousData });
}

export function useSaveBenefitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: BenefitInput | BenefitUpdateInput }) =>
      id ? api.updateBenefit(id, input as BenefitUpdateInput) : api.createBenefit(input as BenefitInput),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminLoyaltyKeys.benefits() }),
    meta: { silentError: true },
  });
}

export function useToggleBenefitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => api.updateBenefit(id, { active }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminLoyaltyKeys.benefits() }),
  });
}


export function useCouponAnalyticsQuery(period: CouponAnalyticsPeriod) {
  return useQuery({ queryKey: adminLoyaltyKeys.couponAnalyticsPeriod(period), queryFn: () => api.getCouponAnalytics(period), placeholderData: keepPreviousData });
}
