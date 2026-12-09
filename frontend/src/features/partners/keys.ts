import type { PartnerStatus } from "@viajar/contracts";

export interface AdminPartnerListParams {
  status: PartnerStatus | undefined;
  page: number;
  pageSize: number;
}

export const partnerKeys = {
  all: ["partners"] as const,
  mine: () => [...partnerKeys.all, "me"] as const,
  adminLists: () => [...partnerKeys.all, "admin"] as const,
  adminList: (params: AdminPartnerListParams) => [...partnerKeys.adminLists(), params] as const,
};
