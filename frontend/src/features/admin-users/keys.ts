import type { RoleCode, UserStatus } from "@viajar/contracts";

export interface AdminUserListParams {
  q?: string;
  role?: RoleCode;
  status?: UserStatus;
  page: number;
  pageSize: number;
}

export const adminUserKeys = {
  all: ["admin-users"] as const,
  lists: () => [...adminUserKeys.all, "list"] as const,
  list: (params: AdminUserListParams) => [...adminUserKeys.lists(), params] as const,
};
