"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { AccommodationDetail } from "@viajar/contracts";
import * as lodgingApi from "./api";
import { lodgingKeys, type StayParams } from "./keys";

export function useAccommodationQuery(slug: string, stay: StayParams, initialData?: AccommodationDetail | null) {
  return useQuery({
    queryKey: lodgingKeys.detail(slug, stay),
    queryFn: () => lodgingApi.getAccommodation(slug, stay),
    initialData: initialData ?? undefined,
    initialDataUpdatedAt: 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useAvailabilityQuery(slug: string, unitId: string | undefined, from: string, to: string) {
  return useQuery({
    queryKey: lodgingKeys.availability(slug, unitId ?? "", from, to),
    queryFn: () => lodgingApi.getAvailability(slug, unitId ?? "", from, to),
    enabled: Boolean(unitId),
    placeholderData: keepPreviousData,
  });
}
