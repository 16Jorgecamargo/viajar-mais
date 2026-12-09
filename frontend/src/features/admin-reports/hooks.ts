"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { downloadReportCsv, fetchFinancialReport, fetchReservationReport } from "./api";
import { adminReportKeys, type ReportKind, type ReportPeriod } from "./keys";

export function useReservationReportQuery(period: ReportPeriod, enabled: boolean) {
  return useQuery({ queryKey: adminReportKeys.report("reservations", period), queryFn: () => fetchReservationReport(period), enabled, placeholderData: keepPreviousData });
}

export function useFinancialReportQuery(period: ReportPeriod, enabled: boolean) {
  return useQuery({ queryKey: adminReportKeys.report("financial", period), queryFn: () => fetchFinancialReport(period), enabled, placeholderData: keepPreviousData });
}

export function useDownloadReportMutation() {
  return useMutation({ mutationFn: ({ kind, period }: { kind: ReportKind; period: ReportPeriod }) => downloadReportCsv(kind, period) });
}
