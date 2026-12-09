"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { DestinationDetail } from "@viajar/contracts";
import * as geoApi from "./api";
import { geoKeys, type DestinationListParams } from "./keys";

export function useRegionsQuery() {
  return useQuery({ queryKey: geoKeys.regions(), queryFn: geoApi.listRegions, staleTime: 10 * 60_000 });
}

export function useDestinationsQuery(params: DestinationListParams, enabled = true) {
  return useQuery({
    queryKey: geoKeys.destinations(params),
    queryFn: () => geoApi.listDestinations(params),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
    enabled,
  });
}

export function useDestinationQuery(slug: string, initialData?: DestinationDetail | null, enabled = true) {
  return useQuery({
    queryKey: geoKeys.destination(slug),
    queryFn: () => geoApi.getDestination(slug),
    initialData: initialData ?? undefined,
    staleTime: 60_000,
    enabled: enabled && slug.length > 0,
  });
}
