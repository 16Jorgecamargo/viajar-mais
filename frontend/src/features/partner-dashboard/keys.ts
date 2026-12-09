export interface ReviewListParams {
  page: number;
  pageSize: number;
}

export interface ReportParams {
  from: string;
  to: string;
}

export const partnerDashboardKeys = {
  all: ["partner-dashboard"] as const,
  dashboard: () => [...partnerDashboardKeys.all, "overview"] as const,
  reviews: () => [...partnerDashboardKeys.all, "reviews"] as const,
  reviewList: (params: ReviewListParams) => [...partnerDashboardKeys.reviews(), params] as const,
  report: (params: ReportParams) => [...partnerDashboardKeys.all, "report", params] as const,
};
