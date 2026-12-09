import type { Paginated, PartnerDashboard, PartnerReport, ReviewView } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { ReportParams, ReviewListParams } from "./keys";

export async function getPartnerDashboard(): Promise<PartnerDashboard> {
  const { data } = await http.get<PartnerDashboard>("/partner/dashboard");
  return data;
}

export async function listPartnerReviews(params: ReviewListParams): Promise<Paginated<ReviewView>> {
  const { data } = await http.get<Paginated<ReviewView>>("/partner/reviews", { params });
  return data;
}

export async function replyToReview(id: string, reply: string): Promise<ReviewView> {
  const { data } = await http.post<ReviewView>(`/reviews/${id}/reply`, { reply });
  return data;
}

export async function getPartnerReport(params: ReportParams): Promise<PartnerReport> {
  const { data } = await http.get<PartnerReport>("/partner/reports", { params: { ...params, format: "json" } });
  return data;
}

export async function downloadPartnerReportCsv(params: ReportParams): Promise<Blob> {
  const { data } = await http.get<Blob>("/partner/reports", {
    params: { ...params, format: "csv" },
    responseType: "blob",
    headers: { Accept: "text/csv" },
  });
  return data;
}
