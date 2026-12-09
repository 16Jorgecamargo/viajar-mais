import type { CategoryScope, ListingStatus } from "@viajar/contracts";

export interface ListingListParams {
  status: ListingStatus | undefined;
  page: number;
  pageSize: number;
}

export type ListingKind = "accommodation" | "experience";

export const partnerListingKeys = {
  all: ["partner-listings"] as const,
  accommodations: () => [...partnerListingKeys.all, "accommodations"] as const,
  accommodationList: (params: ListingListParams) => [...partnerListingKeys.accommodations(), "list", params] as const,
  accommodation: (id: string) => [...partnerListingKeys.accommodations(), "detail", id] as const,
  units: (accommodationId: string) => [...partnerListingKeys.accommodation(accommodationId), "units"] as const,
  experiences: () => [...partnerListingKeys.all, "experiences"] as const,
  experienceList: (params: ListingListParams) => [...partnerListingKeys.experiences(), "list", params] as const,
  experience: (id: string) => [...partnerListingKeys.experiences(), "detail", id] as const,
  photos: (kind: ListingKind, id: string) => [...partnerListingKeys.all, "photos", kind, id] as const,
  availability: (unitId: string, from: string, to: string) => [...partnerListingKeys.all, "availability", unitId, from, to] as const,
  availabilityFor: (unitId: string) => [...partnerListingKeys.all, "availability", unitId] as const,
  categories: (scope: CategoryScope) => ["catalog", "categories", scope] as const,
  amenities: () => ["catalog", "amenities"] as const,
  destinations: (q: string) => ["catalog", "destinations", "search", q] as const,
};
