export const publicItineraryKeys = {
  all: ["itineraries-public"] as const,
  list: (page: number) => [...publicItineraryKeys.all, "list", page] as const,
  detail: (slug: string) => [...publicItineraryKeys.all, "detail", slug] as const,
};
