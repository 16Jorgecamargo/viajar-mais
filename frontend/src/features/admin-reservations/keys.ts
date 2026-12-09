import type { ReservationKind, ReservationStatus } from "@viajar/contracts";

export interface AdminReservationListParams {
  status?: ReservationStatus;
  kind?: ReservationKind;
  code?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export const adminReservationKeys = {
  all: ["admin-reservations"] as const,
  lists: () => [...adminReservationKeys.all, "list"] as const,
  list: (params: AdminReservationListParams) => [...adminReservationKeys.lists(), params] as const,
};
