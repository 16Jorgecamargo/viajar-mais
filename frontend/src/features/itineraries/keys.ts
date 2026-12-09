import type { FavoriteTarget, SearchType } from "@viajar/contracts";

export interface ItineraryListParams {
  page: number;
  pageSize: number;
}

export interface ItinerarySearchParams {
  type: SearchType;
  q: string;
  pageSize: number;
}

export interface ItineraryFavoriteParams {
  target?: FavoriteTarget;
  pageSize: number;
}

export const itineraryKeys = {
  all: ["itineraries"] as const,
  lists: () => [...itineraryKeys.all, "list"] as const,
  list: (params: ItineraryListParams) => [...itineraryKeys.lists(), params] as const,
  detail: (id: string) => [...itineraryKeys.all, "detail", id] as const,
  summary: (id: string) => [...itineraryKeys.all, "summary", id] as const,
  search: (params: ItinerarySearchParams) => [...itineraryKeys.all, "search", params] as const,
  favorites: (params: ItineraryFavoriteParams) => [...itineraryKeys.all, "favorites", params] as const,
};
