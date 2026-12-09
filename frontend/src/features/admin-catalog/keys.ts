import type { CategoryScope, DestinationStatus } from "@viajar/contracts";

export interface AdminDestinationListParams {
  q?: string;
  region?: string;
  status?: DestinationStatus;
  featured?: boolean;
  category?: string;
  page: number;
  pageSize: number;
}

export const adminCatalogKeys = {
  all: ["admin-catalog"] as const,
  destinations: () => [...adminCatalogKeys.all, "destinations"] as const,
  destinationList: (params: AdminDestinationListParams) => [...adminCatalogKeys.destinations(), "list", params] as const,
  destination: (id: string) => [...adminCatalogKeys.destinations(), "detail", id] as const,
  regions: () => [...adminCatalogKeys.all, "regions"] as const,
  categories: () => [...adminCatalogKeys.all, "categories"] as const,
  categoryList: (scope: CategoryScope | undefined) => [...adminCatalogKeys.categories(), scope ?? "all"] as const,
  amenities: () => [...adminCatalogKeys.all, "amenities"] as const,
};
