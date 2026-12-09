import type { ListingStatus, ListingType } from "@viajar/contracts";

export interface AdminListingListParams {
  type: ListingType | undefined;
  status: ListingStatus | undefined;
  q: string | undefined;
  page: number;
  pageSize: number;
}

export const adminListingKeys = {
  all: ["admin-listings"] as const,
  lists: () => [...adminListingKeys.all, "list"] as const,
  list: (params: AdminListingListParams) => [...adminListingKeys.lists(), params] as const,
  details: () => [...adminListingKeys.all, "detail"] as const,
  detail: (type: ListingType, id: string) => [...adminListingKeys.details(), type, id] as const,
};
