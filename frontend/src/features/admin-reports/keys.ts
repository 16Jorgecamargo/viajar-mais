export type ReportKind = "reservations" | "financial";

export interface ReportPeriod {
  from: string;
  to: string;
}

export const adminReportKeys = {
  all: ["admin-reports"] as const,
  report: (kind: ReportKind, period: ReportPeriod) => [...adminReportKeys.all, kind, period] as const,
};
