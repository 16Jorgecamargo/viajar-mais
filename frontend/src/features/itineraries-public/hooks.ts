"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { PublicItinerary } from "@viajar/contracts";
import * as itinerariesApi from "./api";
import { publicItineraryKeys } from "./keys";

export function usePublicItinerariesQuery(page: number) {
  return useQuery({ queryKey: publicItineraryKeys.list(page), queryFn: () => itinerariesApi.listPublicItineraries(page), placeholderData: keepPreviousData });
}

export function usePublicItineraryQuery(slug: string, initialData?: PublicItinerary | null) {
  return useQuery({ queryKey: publicItineraryKeys.detail(slug), queryFn: () => itinerariesApi.getPublicItinerary(slug), initialData: initialData ?? undefined });
}
