import type { AccommodationPage, ExperiencePage, SearchResult, SearchType } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { ApiSearchQuery } from "./filters";

function sharedParams(query: ApiSearchQuery) {
  return {
    q: query.q,
    destination: query.destination,
    region: query.region,
    category: query.category,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    minRating: query.minRating,
    sort: query.sort,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function searchCatalog(type: SearchType, query: ApiSearchQuery): Promise<SearchResult> {
  if (type === "accommodation") {
    const params = { ...sharedParams(query), guests: query.guests, amenities: query.amenities, checkIn: query.checkIn, checkOut: query.checkOut };
    const { data } = await http.get<AccommodationPage>("/accommodations", { params });
    return { type, accommodations: data, experiences: null, totals: { accommodations: data.meta.total, experiences: 0 } };
  }
  if (type === "experience") {
    const params = { ...sharedParams(query), date: query.date, participants: query.participants };
    const { data } = await http.get<ExperiencePage>("/experiences", { params });
    return { type, accommodations: null, experiences: data, totals: { accommodations: 0, experiences: data.meta.total } };
  }
  const { data } = await http.get<SearchResult>("/search", { params: { ...query, type } });
  return data;
}
