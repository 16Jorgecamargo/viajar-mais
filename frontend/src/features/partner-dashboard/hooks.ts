"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Paginated, ReviewView } from "@viajar/contracts";
import * as dashboardApi from "./api";
import { partnerDashboardKeys, type ReportParams, type ReviewListParams } from "./keys";

export function usePartnerDashboardQuery() {
  return useQuery({ queryKey: partnerDashboardKeys.dashboard(), queryFn: dashboardApi.getPartnerDashboard });
}

export function usePartnerReviewsQuery(params: ReviewListParams) {
  return useQuery({
    queryKey: partnerDashboardKeys.reviewList(params),
    queryFn: () => dashboardApi.listPartnerReviews(params),
    placeholderData: keepPreviousData,
  });
}

export function useReplyReviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reply }: { id: string; reply: string }) => dashboardApi.replyToReview(id, reply),
    onSuccess: (saved) => {
      queryClient.setQueriesData<Paginated<ReviewView>>({ queryKey: partnerDashboardKeys.reviews() }, (current) =>
        current ? { ...current, data: current.data.map((review) => (review.id === saved.id ? saved : review)) } : current,
      );
      void queryClient.invalidateQueries({ queryKey: partnerDashboardKeys.dashboard() });
    },
    meta: { silentError: true },
  });
}

export function usePartnerReportQuery(params: ReportParams, enabled: boolean) {
  return useQuery({
    queryKey: partnerDashboardKeys.report(params),
    queryFn: () => dashboardApi.getPartnerReport(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useDownloadReportMutation() {
  return useMutation({ mutationFn: (params: ReportParams) => dashboardApi.downloadPartnerReportCsv(params) });
}
