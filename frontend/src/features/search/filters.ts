import { searchSorts, type SearchSort, type SearchType } from "@viajar/contracts";

export type SearchMode = SearchType;

export interface SearchFilters {
  type: SearchType;
  q?: string;
  destination?: string;
  region?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  guests?: number;
  amenities: string[];
  checkIn?: string;
  checkOut?: string;
  date?: string;
  sort: SearchSort;
  page: number;
}

export const SEARCH_PAGE_SIZE = 12;

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface ReadableParams {
  get(name: string): string | null;
}

function readInt(params: ReadableParams, key: string, min: number, max: number): number | undefined {
  const raw = params.get(key);
  if (raw === null || raw === "") return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value)) return undefined;
  const rounded = Math.round(value);
  if (rounded < min || rounded > max) return undefined;
  return rounded;
}

function readSlug(params: ReadableParams, key: string): string | undefined {
  const raw = params.get(key)?.trim();
  return raw && slugPattern.test(raw) ? raw : undefined;
}

function readDate(params: ReadableParams, key: string): string | undefined {
  const raw = params.get(key);
  return raw && isoDatePattern.test(raw) ? raw : undefined;
}

export function parseSearchFilters(params: ReadableParams, mode: SearchMode): SearchFilters {
  const rawType = params.get("tipo");
  const type: SearchType =
    mode !== "all" ? mode : rawType === "hospedagens" ? "accommodation" : rawType === "experiencias" ? "experience" : "all";
  const rawSort = params.get("ordem");
  const sort = searchSorts.includes(rawSort as SearchSort) ? (rawSort as SearchSort) : "relevance";
  const amenities = (params.get("comodidades") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => slugPattern.test(item));
  let checkIn = readDate(params, "checkIn");
  let checkOut = readDate(params, "checkOut");
  if (!checkIn || !checkOut || checkOut <= checkIn) {
    checkIn = undefined;
    checkOut = undefined;
  }
  let minPrice = readInt(params, "precoMin", 0, 100_000_000);
  let maxPrice = readInt(params, "precoMax", 0, 100_000_000);
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  return {
    type,
    q: params.get("q")?.trim().slice(0, 120) || undefined,
    destination: readSlug(params, "destino"),
    region: readSlug(params, "regiao"),
    category: type === "all" ? undefined : readSlug(params, "categoria"),
    minPrice,
    maxPrice,
    minRating: readInt(params, "nota", 1, 5),
    guests: readInt(params, "hospedes", 1, type === "experience" ? 50 : 30),
    amenities: type === "experience" ? [] : amenities,
    checkIn: type === "experience" ? undefined : checkIn,
    checkOut: type === "experience" ? undefined : checkOut,
    date: type === "experience" ? readDate(params, "data") : undefined,
    sort,
    page: readInt(params, "pagina", 1, 10_000) ?? 1,
  };
}

export function serializeSearchFilters(filters: SearchFilters, mode: SearchMode): string {
  const params = new URLSearchParams();
  if (mode === "all" && filters.type !== "all") params.set("tipo", filters.type === "accommodation" ? "hospedagens" : "experiencias");
  if (filters.q) params.set("q", filters.q);
  if (filters.destination) params.set("destino", filters.destination);
  if (filters.region) params.set("regiao", filters.region);
  if (filters.category) params.set("categoria", filters.category);
  if (filters.checkIn && filters.checkOut) {
    params.set("checkIn", filters.checkIn);
    params.set("checkOut", filters.checkOut);
  }
  if (filters.date) params.set("data", filters.date);
  if (filters.guests) params.set("hospedes", String(filters.guests));
  if (filters.minPrice !== undefined) params.set("precoMin", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("precoMax", String(filters.maxPrice));
  if (filters.minRating) params.set("nota", String(filters.minRating));
  if (filters.amenities.length > 0) params.set("comodidades", filters.amenities.join(","));
  if (filters.sort !== "relevance") params.set("ordem", filters.sort);
  if (filters.page > 1) params.set("pagina", String(filters.page));
  return params.toString();
}

export function countActiveFilters(filters: SearchFilters): number {
  return [
    filters.q,
    filters.destination,
    filters.region,
    filters.category,
    filters.checkIn,
    filters.date,
    filters.guests,
    filters.minPrice !== undefined || filters.maxPrice !== undefined ? "price" : undefined,
    filters.minRating,
  ].filter(Boolean).length + filters.amenities.length;
}

export function clearedFilters(filters: SearchFilters): SearchFilters {
  return { type: filters.type, amenities: [], sort: filters.sort, page: 1 };
}

export function toApiQuery(filters: SearchFilters) {
  return {
    q: filters.q,
    destination: filters.destination,
    region: filters.region,
    category: filters.category,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    minRating: filters.minRating,
    guests: filters.type === "experience" ? undefined : filters.guests,
    participants: filters.type === "experience" ? filters.guests : undefined,
    amenities: filters.amenities.length > 0 ? filters.amenities.join(",") : undefined,
    checkIn: filters.checkIn,
    checkOut: filters.checkOut,
    date: filters.date,
    sort: filters.sort,
    page: filters.page,
    pageSize: SEARCH_PAGE_SIZE,
  };
}

export type ApiSearchQuery = ReturnType<typeof toApiQuery>;

export const sortLabels: Record<SearchSort, string> = {
  relevance: "Mais relevantes",
  price_asc: "Menor preço",
  price_desc: "Maior preço",
  rating: "Melhor avaliação",
  popularity: "Mais reservados",
};

export function stayQueryString(filters: Pick<SearchFilters, "checkIn" | "checkOut" | "guests">): string {
  const params = new URLSearchParams();
  if (filters.checkIn && filters.checkOut) {
    params.set("checkIn", filters.checkIn);
    params.set("checkOut", filters.checkOut);
  }
  if (filters.guests) params.set("guests", String(filters.guests));
  const query = params.toString();
  return query ? `?${query}` : "";
}
