import type {
  CreateItineraryInput,
  CreateItineraryItemInput,
  Favorite,
  Itinerary,
  ItineraryDay,
  ItineraryItem,
  ItineraryListItem,
  ItinerarySummary,
  Paginated,
  ReorderItineraryItemsInput,
  SearchResult,
  UpdateItineraryDayInput,
  UpdateItineraryInput,
  UpdateItineraryItemInput,
} from "@viajar/contracts";
import { http } from "@/lib/http";
import type { ItineraryFavoriteParams, ItineraryListParams, ItinerarySearchParams } from "./keys";

const base = "/itineraries";

export async function listItineraries(params: ItineraryListParams): Promise<Paginated<ItineraryListItem>> {
  const { data } = await http.get<Paginated<ItineraryListItem>>(base, { params });
  return data;
}

export async function createItinerary(input: CreateItineraryInput): Promise<Itinerary> {
  const { data } = await http.post<Itinerary>(base, input);
  return data;
}

export async function fetchItinerary(id: string): Promise<Itinerary> {
  const { data } = await http.get<Itinerary>(`${base}/${id}`);
  return data;
}

export async function updateItinerary(id: string, input: UpdateItineraryInput): Promise<Itinerary> {
  const { data } = await http.patch<Itinerary>(`${base}/${id}`, input);
  return data;
}

export async function deleteItinerary(id: string): Promise<void> {
  await http.delete(`${base}/${id}`);
}

export async function fetchItinerarySummary(id: string): Promise<ItinerarySummary> {
  const { data } = await http.get<ItinerarySummary>(`${base}/${id}/summary`);
  return data;
}

export async function updateItineraryDay(id: string, dayId: string, input: UpdateItineraryDayInput): Promise<ItineraryDay> {
  const { data } = await http.patch<ItineraryDay>(`${base}/${id}/days/${dayId}`, input);
  return data;
}

export async function createItineraryItem(id: string, dayId: string, input: CreateItineraryItemInput): Promise<ItineraryItem> {
  const { data } = await http.post<ItineraryItem>(`${base}/${id}/days/${dayId}/items`, input);
  return data;
}

export async function updateItineraryItem(id: string, dayId: string, itemId: string, input: UpdateItineraryItemInput): Promise<ItineraryItem> {
  const { data } = await http.patch<ItineraryItem>(`${base}/${id}/days/${dayId}/items/${itemId}`, input);
  return data;
}

export async function deleteItineraryItem(id: string, dayId: string, itemId: string): Promise<void> {
  await http.delete(`${base}/${id}/days/${dayId}/items/${itemId}`);
}

export async function reorderItineraryItems(id: string, input: ReorderItineraryItemsInput): Promise<Itinerary> {
  const { data } = await http.patch<Itinerary>(`${base}/${id}/items/reorder`, input);
  return data;
}

export async function searchServices(params: ItinerarySearchParams): Promise<SearchResult> {
  const { data } = await http.get<SearchResult>("/search", { params: { type: params.type, pageSize: params.pageSize, ...(params.q ? { q: params.q } : {}) } });
  return data;
}

export async function listFavoriteServices(params: ItineraryFavoriteParams): Promise<Paginated<Favorite>> {
  const { data } = await http.get<Paginated<Favorite>>("/favorites", { params: { pageSize: params.pageSize, ...(params.target ? { target: params.target } : {}) } });
  return data;
}
