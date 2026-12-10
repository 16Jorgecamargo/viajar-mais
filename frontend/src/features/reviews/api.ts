import type { CreateReviewInput, MessageResponse, Paginated, PendingReview, ReportReviewInput, ReviewView } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { MyReviewListParams } from "./keys";

export async function createReview(input: CreateReviewInput): Promise<ReviewView> {
  const { data } = await http.post<ReviewView>("/reviews", input);
  return data;
}

export async function listMyReviews(params: MyReviewListParams): Promise<Paginated<ReviewView>> {
  const { data } = await http.get<Paginated<ReviewView>>("/reviews/mine", { params });
  return data;
}

export async function listPendingReviews(): Promise<PendingReview[]> {
  const { data } = await http.get<PendingReview[] | { data: PendingReview[] }>("/reviews/pending");
  return Array.isArray(data) ? data : data.data;
}

export async function reportReview(reviewId: string, input: ReportReviewInput): Promise<MessageResponse> {
  const { data } = await http.post<MessageResponse>(`/reviews/${reviewId}/report`, input);
  return data;
}
