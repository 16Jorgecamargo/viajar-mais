import type { RecommendationType } from "@viajar/contracts";

export interface RecommendationParams {
  type: RecommendationType;
  limit: number;
}

export const recommendationKeys = {
  all: ["recommendations"] as const,
  list: (params: RecommendationParams) => [...recommendationKeys.all, params] as const,
};
