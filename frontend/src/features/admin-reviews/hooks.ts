"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ResolveReviewReportInput } from "@viajar/contracts";
import * as api from "./api";
import { adminReviewKeys, type ReviewReportListParams } from "./keys";

export function useReviewReportsQuery(params: ReviewReportListParams) {
  return useQuery({ queryKey: adminReviewKeys.list(params), queryFn: () => api.listReviewReports(params), placeholderData: keepPreviousData });
}

export function useResolveReviewReportMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ResolveReviewReportInput }) => api.resolveReviewReport(id, input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminReviewKeys.all }),
    meta: { silentError: true },
  });
}
