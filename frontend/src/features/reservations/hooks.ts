"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { CancelReservationInput, ChangeReservationInput, PayReservationInput, QuoteRequest, ReservationDetail } from "@viajar/contracts";
import { loyaltyKeys } from "@/features/loyalty/keys";
import { notificationKeys } from "@/features/notifications/keys";
import { paymentKeys } from "@/features/payments/keys";
import { savedCardKeys } from "@/features/saved-cards/keys";
import { useSessionStore } from "@/stores/session";
import * as reservationsApi from "./api";
import { listingBookingKeys, reservationKeys, type AvailabilityParams, type ReservationListParams } from "./keys";

export function invalidateAfterReservationChange(queryClient: QueryClient, detail?: ReservationDetail) {
  if (detail) queryClient.setQueryData(reservationKeys.detail(detail.code), detail);
  void queryClient.invalidateQueries({ queryKey: reservationKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  void queryClient.invalidateQueries({ queryKey: paymentKeys.all });
  void queryClient.invalidateQueries({ queryKey: loyaltyKeys.all });
  void queryClient.invalidateQueries({ queryKey: ["recommendations"] });
  void queryClient.invalidateQueries({ queryKey: ["reviews"] });
}

export function useAvailabilityQuery(params: AvailabilityParams | null) {
  return useQuery({
    queryKey: params ? reservationKeys.availability(params) : ["availability", "idle"],
    queryFn: () => reservationsApi.fetchAvailability(params as AvailabilityParams),
    enabled: Boolean(params),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useQuoteQuery(request: QuoteRequest | null) {
  return useQuery({
    queryKey: request ? reservationKeys.quote(request) : [...reservationKeys.all, "quote", "idle"],
    queryFn: () => reservationsApi.requestQuote(request as QuoteRequest),
    enabled: Boolean(request),
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
}

export function useCreateReservationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reservationsApi.createReservation,
    onSuccess: (detail) => invalidateAfterReservationChange(queryClient, detail),
    meta: { silentError: true },
  });
}

export function useReservationsQuery(params: ReservationListParams) {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: reservationKeys.list(params),
    queryFn: () => reservationsApi.listReservations(params),
    enabled: authenticated,
    placeholderData: keepPreviousData,
  });
}

export function useReservationQuery(code: string) {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: reservationKeys.detail(code),
    queryFn: () => reservationsApi.fetchReservation(code),
    enabled: authenticated && Boolean(code),
  });
}

export function useCancellationPreviewQuery(code: string, enabled: boolean) {
  return useQuery({
    queryKey: reservationKeys.cancellationPreview(code),
    queryFn: () => reservationsApi.fetchCancellationPreview(code),
    enabled,
    staleTime: 0,
  });
}

export function useCancelReservationMutation(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CancelReservationInput) => reservationsApi.cancelReservation(code, input),
    onSuccess: (detail) => invalidateAfterReservationChange(queryClient, detail),
    meta: { silentError: true, successMessage: "Reserva cancelada. O estorno, quando houver, aparece em Pagamentos." },
  });
}

export function useChangeReservationMutation(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ChangeReservationInput) => reservationsApi.changeReservation(code, input),
    onSuccess: (detail) => invalidateAfterReservationChange(queryClient, detail),
    meta: { silentError: true, successMessage: "Reserva alterada com sucesso." },
  });
}

export function usePayReservationMutation(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PayReservationInput) => reservationsApi.payReservation(code, input),
    onSuccess: (result, input) => {
      if (input.saveCard) void queryClient.invalidateQueries({ queryKey: savedCardKeys.all });
      return invalidateAfterReservationChange(queryClient, result.reservation);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: reservationKeys.detail(code) });
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      void queryClient.invalidateQueries({ queryKey: paymentKeys.all });
    },
    meta: { silentError: true },
  });
}

export function useReceiptQuery(code: string, enabled: boolean) {
  return useQuery({
    queryKey: reservationKeys.receipt(code),
    queryFn: () => reservationsApi.fetchReceipt(code),
    enabled,
  });
}

export function useExperienceSessionsQuery(slug: string, enabled: boolean) {
  return useQuery({ queryKey: listingBookingKeys.sessions(slug), queryFn: () => reservationsApi.fetchExperienceSessions(slug), enabled });
}

export function useAccommodationUnitsQuery(slug: string, enabled: boolean) {
  return useQuery({ queryKey: listingBookingKeys.units(slug), queryFn: () => reservationsApi.fetchAccommodationUnits(slug), enabled });
}
