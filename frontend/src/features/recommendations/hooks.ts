"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/stores/session";
import * as recommendationsApi from "./api";
import { recommendationKeys, type RecommendationParams } from "./keys";

export function useRecommendationsQuery(params: RecommendationParams) {
  const status = useSessionStore((state) => state.status);
  return useQuery({
    queryKey: recommendationKeys.list(params),
    queryFn: () => recommendationsApi.fetchRecommendations(params),
    enabled: status === "authenticated" || status === "anonymous",
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
