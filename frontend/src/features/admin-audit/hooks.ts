"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listAuditLogs } from "./api";
import { adminAuditKeys, type AuditLogListParams } from "./keys";

export function useAuditLogsQuery(params: AuditLogListParams) {
  return useQuery({ queryKey: adminAuditKeys.list(params), queryFn: () => listAuditLogs(params), placeholderData: keepPreviousData });
}
