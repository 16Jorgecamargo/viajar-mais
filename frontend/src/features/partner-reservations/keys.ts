import type { ReservationStatus } from "@viajar/contracts";

export interface PartnerReservationParams {
  status: ReservationStatus | undefined;
  listingId: string | undefined;
  from: string | undefined;
  to: string | undefined;
  page: number;
  pageSize: number;
}

export const partnerReservationKeys = {
  all: ["partner-reservations"] as const,
  lists: () => [...partnerReservationKeys.all, "list"] as const,
  list: (params: PartnerReservationParams) => [...partnerReservationKeys.lists(), params] as const,
};
