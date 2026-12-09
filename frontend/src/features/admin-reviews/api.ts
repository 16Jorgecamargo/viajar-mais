import type { Paginated, ResolveReviewReportInput, ReviewReportView } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { ReviewReportListParams } from "./keys";

export async function listReviewReports(params: ReviewReportListParams): Promise<Paginated<ReviewReportView>> {
  const { data } = await http.get<Paginated<ReviewReportView>>("/admin/review-reports", {
    params: { page: params.page, pageSize: params.pageSize, ...(params.status ? { status: params.status } : {}) },
  });
  return data;
}

export async function resolveReviewReport(id: string, input: ResolveReviewReportInput): Promise<ReviewReportView> {
  const { data } = await http.post<ReviewReportView>(`/admin/review-reports/${id}/resolve`, input);
  return data;
}
