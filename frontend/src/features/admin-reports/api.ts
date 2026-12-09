import type { FinancialReport, ReservationReport } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { ReportKind, ReportPeriod } from "./keys";

export async function fetchReservationReport(period: ReportPeriod): Promise<ReservationReport> {
  const { data } = await http.get<ReservationReport>("/admin/reports/reservations", { params: { ...period, format: "json" } });
  return data;
}

export async function fetchFinancialReport(period: ReportPeriod): Promise<FinancialReport> {
  const { data } = await http.get<FinancialReport>("/admin/reports/financial", { params: { ...period, format: "json" } });
  return data;
}

const csvPaths: Record<ReportKind, string> = { reservations: "/admin/reports/reservations", financial: "/admin/reports/financial" };
const csvPrefixes: Record<ReportKind, string> = { reservations: "reservas", financial: "financeiro" };

function fileNameFrom(disposition: unknown, fallback: string): string {
  if (typeof disposition !== "string") return fallback;
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  return match?.[1] ?? fallback;
}

export async function downloadReportCsv(kind: ReportKind, period: ReportPeriod): Promise<string> {
  const response = await http.get<Blob>(csvPaths[kind], { params: { ...period, format: "csv" }, responseType: "blob", headers: { Accept: "text/csv" } });
  const fileName = fileNameFrom(response.headers["content-disposition"], `${csvPrefixes[kind]}-${period.from}-a-${period.to}.csv`);
  const url = URL.createObjectURL(response.data);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}
