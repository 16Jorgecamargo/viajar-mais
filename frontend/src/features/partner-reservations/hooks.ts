"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CancelReservationInput } from "@viajar/contracts";
import { partnerDashboardKeys } from "@/features/partner-dashboard/keys";
import * as reservationsApi from "./api";
import { partnerReservationKeys, type PartnerReservationParams } from "./keys";

export function usePartnerReservationsQuery(params: PartnerReservationParams) {
  return useQuery({
    queryKey: partnerReservationKeys.list(params),
    queryFn: () => reservationsApi.listPartnerReservations(params),
    placeholderData: keepPreviousData,
  });
}

function useReservationInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: partnerReservationKeys.lists() });
    void queryClient.invalidateQueries({ queryKey: partnerDashboardKeys.dashboard() });
  };
}

export function useCompleteReservationMutation() {
  const invalidate = useReservationInvalidation();
  return useMutation({
    mutationFn: (code: string) => reservationsApi.completeReservation(code),
    onSuccess: invalidate,
    meta: { silentError: true },
  });
}

export function useCancelPartnerReservationMutation() {
  const invalidate = useReservationInvalidation();
  return useMutation({
    mutationFn: ({ code, input }: { code: string; input: CancelReservationInput }) => reservationsApi.cancelReservation(code, input),
    onSuccess: invalidate,
    meta: { silentError: true },
  });
}
