import type { CategoryScope, ReviewSort } from "@viajar/contracts";

export type ReviewTarget = "accommodation" | "experience";

export interface ReviewListParams {
  sort: ReviewSort;
  page: number;
  pageSize: number;
}

export const catalogKeys = {
  all: ["catalog"] as const,
  categories: (scope: CategoryScope) => [...catalogKeys.all, "categories", scope] as const,
  amenities: () => [...catalogKeys.all, "amenities"] as const,
  reviews: (target: ReviewTarget, id: string, params: ReviewListParams) => [...catalogKeys.all, "reviews", target, id, params] as const,
};
