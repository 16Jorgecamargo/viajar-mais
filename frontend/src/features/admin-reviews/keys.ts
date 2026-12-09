import type { ReportStatus } from "@viajar/contracts";

export interface ReviewReportListParams {
  status: ReportStatus | undefined;
  page: number;
  pageSize: number;
}

export const adminReviewKeys = {
  all: ["admin-review-reports"] as const,
  lists: () => [...adminReviewKeys.all, "list"] as const,
  list: (params: ReviewReportListParams) => [...adminReviewKeys.lists(), params] as const,
};
