import type { RecommendationList } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { RecommendationParams } from "./keys";

export async function fetchRecommendations(params: RecommendationParams): Promise<RecommendationList> {
  const { data } = await http.get<RecommendationList>("/recommendations", { params });
  return data;
}
