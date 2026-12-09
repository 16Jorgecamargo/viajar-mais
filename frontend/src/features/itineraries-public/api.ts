import type { Paginated, PublicItinerary, PublicItineraryListItem } from "@viajar/contracts";
import { http } from "@/lib/http";

export const PUBLIC_ITINERARY_PAGE_SIZE = 12;

export async function listPublicItineraries(page: number): Promise<Paginated<PublicItineraryListItem>> {
  const { data } = await http.get<Paginated<PublicItineraryListItem>>("/itineraries/public", { params: { page, pageSize: PUBLIC_ITINERARY_PAGE_SIZE } });
  return data;
}

export async function getPublicItinerary(slug: string): Promise<PublicItinerary> {
  const { data } = await http.get<PublicItinerary>(`/itineraries/public/${encodeURIComponent(slug)}`);
  return data;
}
