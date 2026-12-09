import type { QuoteRequest, ReservationKind, ReservationStatus } from "@viajar/contracts";

export interface ReservationListParams {
  status?: ReservationStatus;
  kind?: ReservationKind;
  page: number;
  pageSize: number;
}

export interface AvailabilityParams {
  slug: string;
  unitId: string;
  from: string;
  to: string;
}

export const reservationKeys = {
  all: ["reservations"] as const,
  lists: () => [...reservationKeys.all, "list"] as const,
  list: (params: ReservationListParams) => [...reservationKeys.lists(), params] as const,
  details: () => [...reservationKeys.all, "detail"] as const,
  detail: (code: string) => [...reservationKeys.details(), code] as const,
  receipt: (code: string) => [...reservationKeys.all, "receipt", code] as const,
  cancellationPreview: (code: string) => [...reservationKeys.all, "cancellation-preview", code] as const,
  quote: (request: QuoteRequest) => [...reservationKeys.all, "quote", request] as const,
  availability: (params: AvailabilityParams) => ["availability", params] as const,
};

export const listingBookingKeys = {
  sessions: (slug: string) => ["experience-sessions", slug] as const,
  units: (slug: string) => ["accommodation-units", slug] as const,
};
