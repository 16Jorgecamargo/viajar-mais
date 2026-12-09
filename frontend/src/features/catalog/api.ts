import type { AmenityList, CategoryList, CategoryScope, Paginated, ReviewView } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { ReviewListParams, ReviewTarget } from "./keys";

export async function listCategories(scope: CategoryScope): Promise<CategoryList> {
  const { data } = await http.get<CategoryList>("/categories", { params: { scope } });
  return data;
}

export async function listAmenities(): Promise<AmenityList> {
  const { data } = await http.get<AmenityList>("/amenities");
  return data;
}

export async function listListingReviews(target: ReviewTarget, id: string, params: ReviewListParams): Promise<Paginated<ReviewView>> {
  const { data } = await http.get<Paginated<ReviewView>>(`/reviews/${target}/${id}`, { params });
  return data;
}
