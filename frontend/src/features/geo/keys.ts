export interface DestinationListParams {
  region?: string;
  q?: string;
  featured?: boolean;
  page?: number;
  pageSize?: number;
}

export const geoKeys = {
  all: ["geo"] as const,
  regions: () => [...geoKeys.all, "regions"] as const,
  destinations: (params: DestinationListParams) => [...geoKeys.all, "destinations", params] as const,
  destination: (slug: string) => [...geoKeys.all, "destination", slug] as const,
};
