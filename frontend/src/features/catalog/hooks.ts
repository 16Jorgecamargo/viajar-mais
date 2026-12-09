"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { CategoryScope } from "@viajar/contracts";
import * as catalogApi from "./api";
import { catalogKeys, type ReviewListParams, type ReviewTarget } from "./keys";

export function useCategoriesQuery(scope: CategoryScope, enabled = true) {
  return useQuery({ queryKey: catalogKeys.categories(scope), queryFn: () => catalogApi.listCategories(scope), staleTime: 10 * 60_000, enabled });
}

export function useAmenitiesQuery(enabled = true) {
  return useQuery({ queryKey: catalogKeys.amenities(), queryFn: catalogApi.listAmenities, staleTime: 10 * 60_000, enabled });
}

export function useListingReviewsQuery(target: ReviewTarget, id: string, params: ReviewListParams) {
  return useQuery({
    queryKey: catalogKeys.reviews(target, id, params),
    queryFn: () => catalogApi.listListingReviews(target, id, params),
    placeholderData: keepPreviousData,
  });
}
