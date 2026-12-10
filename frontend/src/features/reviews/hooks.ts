"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationKeys } from "@/features/notifications/keys";
import { useSessionStore } from "@/stores/session";
import * as reviewsApi from "./api";
import { reviewKeys, type MyReviewListParams } from "./keys";

export function useMyReviewsQuery(params: MyReviewListParams) {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: reviewKeys.mine(params),
    queryFn: () => reviewsApi.listMyReviews(params),
    enabled: authenticated,
    placeholderData: keepPreviousData,
  });
}

export function usePendingReviewsQuery() {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({ queryKey: reviewKeys.pending(), queryFn: reviewsApi.listPendingReviews, enabled: authenticated });
}

export function useCreateReviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reviewsApi.createReview,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["reservations"] });
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["loyalty"] });
    },
    meta: { silentError: true, successMessage: "Obrigado! Sua avaliação foi publicada." },
  });
}

export function useReportReviewMutation(reviewId: string) {
  return useMutation({
    mutationFn: (input: Parameters<typeof reviewsApi.reportReview>[1]) => reviewsApi.reportReview(reviewId, input),
    meta: { silentError: true, successMessage: "Denúncia enviada. A equipe Viajar+ vai analisar." },
  });
}
