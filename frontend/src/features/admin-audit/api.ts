import type { AuditLogEntry, Paginated } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AuditLogListParams } from "./keys";

export async function listAuditLogs(params: AuditLogListParams): Promise<Paginated<AuditLogEntry>> {
  const { data } = await http.get<Paginated<AuditLogEntry>>("/admin/audit-logs", { params });
  return data;
}
