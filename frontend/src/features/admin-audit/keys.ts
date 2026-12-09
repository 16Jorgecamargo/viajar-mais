export interface AuditLogListParams {
  actorId?: string;
  action?: string;
  entity?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export const adminAuditKeys = {
  all: ["admin-audit"] as const,
  lists: () => [...adminAuditKeys.all, "list"] as const,
  list: (params: AuditLogListParams) => [...adminAuditKeys.lists(), params] as const,
};
