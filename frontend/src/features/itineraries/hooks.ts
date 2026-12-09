"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateItineraryItemInput,
  Itinerary,
  ReorderItineraryItemsInput,
  UpdateItineraryDayInput,
  UpdateItineraryInput,
  UpdateItineraryItemInput,
} from "@viajar/contracts";
import { useSessionStore } from "@/stores/session";
import * as itinerariesApi from "./api";
import { itineraryKeys, type ItineraryFavoriteParams, type ItineraryListParams, type ItinerarySearchParams } from "./keys";

function useAuthenticated() {
  return useSessionStore((state) => state.status === "authenticated");
}

function useRefreshItinerary(id: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: itineraryKeys.detail(id) });
    void queryClient.invalidateQueries({ queryKey: itineraryKeys.summary(id) });
    void queryClient.invalidateQueries({ queryKey: itineraryKeys.lists() });
  };
}

export function useItinerariesQuery(params: ItineraryListParams) {
  const authenticated = useAuthenticated();
  return useQuery({
    queryKey: itineraryKeys.list(params),
    queryFn: () => itinerariesApi.listItineraries(params),
    enabled: authenticated,
    placeholderData: keepPreviousData,
  });
}

export function useItineraryQuery(id: string) {
  const authenticated = useAuthenticated();
  return useQuery({ queryKey: itineraryKeys.detail(id), queryFn: () => itinerariesApi.fetchItinerary(id), enabled: authenticated && Boolean(id) });
}

export function useItinerarySummaryQuery(id: string) {
  const authenticated = useAuthenticated();
  return useQuery({ queryKey: itineraryKeys.summary(id), queryFn: () => itinerariesApi.fetchItinerarySummary(id), enabled: authenticated && Boolean(id) });
}

export function useCreateItineraryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: itinerariesApi.createItinerary,
    onSuccess: (itinerary) => {
      queryClient.setQueryData(itineraryKeys.detail(itinerary.id), itinerary);
      void queryClient.invalidateQueries({ queryKey: itineraryKeys.lists() });
    },
    meta: { silentError: true, successMessage: "Roteiro criado. Agora é só montar os dias." },
  });
}

export function useDeleteItineraryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: itinerariesApi.deleteItinerary,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: itineraryKeys.lists() }),
    meta: { successMessage: "Roteiro excluído." },
  });
}

export function useUpdateItineraryMutation(id: string) {
  const queryClient = useQueryClient();
  const refresh = useRefreshItinerary(id);
  return useMutation({
    mutationFn: (input: UpdateItineraryInput) => itinerariesApi.updateItinerary(id, input),
    onSuccess: (itinerary) => {
      queryClient.setQueryData(itineraryKeys.detail(id), itinerary);
      refresh();
    },
    meta: { silentError: true },
  });
}

export function useUpdateItineraryDayMutation(id: string) {
  const refresh = useRefreshItinerary(id);
  return useMutation({
    mutationFn: ({ dayId, input }: { dayId: string; input: UpdateItineraryDayInput }) => itinerariesApi.updateItineraryDay(id, dayId, input),
    onSuccess: refresh,
  });
}

export function useCreateItineraryItemMutation(id: string) {
  const refresh = useRefreshItinerary(id);
  return useMutation({
    mutationFn: ({ dayId, input }: { dayId: string; input: CreateItineraryItemInput }) => itinerariesApi.createItineraryItem(id, dayId, input),
    onSuccess: refresh,
    meta: { silentError: true, successMessage: "Atividade adicionada ao roteiro." },
  });
}

export function useUpdateItineraryItemMutation(id: string) {
  const refresh = useRefreshItinerary(id);
  return useMutation({
    mutationFn: ({ dayId, itemId, input }: { dayId: string; itemId: string; input: UpdateItineraryItemInput }) =>
      itinerariesApi.updateItineraryItem(id, dayId, itemId, input),
    onSuccess: refresh,
    meta: { silentError: true },
  });
}

export function useDeleteItineraryItemMutation(id: string) {
  const refresh = useRefreshItinerary(id);
  return useMutation({
    mutationFn: ({ dayId, itemId }: { dayId: string; itemId: string }) => itinerariesApi.deleteItineraryItem(id, dayId, itemId),
    onSuccess: refresh,
    meta: { successMessage: "Atividade removida." },
  });
}

export function useReorderItineraryMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ input }: { input: ReorderItineraryItemsInput; optimistic: Itinerary; previous: Itinerary }) => itinerariesApi.reorderItineraryItems(id, input),
    onMutate: async ({ optimistic }) => {
      await queryClient.cancelQueries({ queryKey: itineraryKeys.detail(id) });
      queryClient.setQueryData(itineraryKeys.detail(id), optimistic);
    },
    onError: (_error, { previous }) => {
      queryClient.setQueryData(itineraryKeys.detail(id), previous);
    },
    onSuccess: (itinerary) => {
      queryClient.setQueryData(itineraryKeys.detail(id), itinerary);
      void queryClient.invalidateQueries({ queryKey: itineraryKeys.summary(id) });
    },
  });
}

export function useItinerarySearchQuery(params: ItinerarySearchParams, enabled: boolean) {
  return useQuery({
    queryKey: itineraryKeys.search(params),
    queryFn: () => itinerariesApi.searchServices(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useItineraryFavoritesQuery(params: ItineraryFavoriteParams, enabled: boolean) {
  const authenticated = useAuthenticated();
  return useQuery({
    queryKey: itineraryKeys.favorites(params),
    queryFn: () => itinerariesApi.listFavoriteServices(params),
    enabled: enabled && authenticated,
  });
}
