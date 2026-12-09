import type { CancelReservationInput, Paginated, ReservationDetail, ReservationSummary } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { PartnerReservationParams } from "./keys";

export async function listPartnerReservations(params: PartnerReservationParams): Promise<Paginated<ReservationSummary>> {
  const { data } = await http.get<Paginated<ReservationSummary>>("/partner/reservations", {
    params: {
      page: params.page,
      pageSize: params.pageSize,
      ...(params.status ? { status: params.status } : {}),
      ...(params.listingId ? { listingId: params.listingId } : {}),
      ...(params.from ? { from: params.from } : {}),
      ...(params.to ? { to: params.to } : {}),
    },
  });
  return data;
}

export async function completeReservation(code: string): Promise<ReservationDetail> {
  const { data } = await http.post<ReservationDetail>(`/partner/reservations/${encodeURIComponent(code)}/complete`);
  return data;
}

export async function cancelReservation(code: string, input: CancelReservationInput): Promise<ReservationDetail> {
  const { data } = await http.post<ReservationDetail>(`/partner/reservations/${encodeURIComponent(code)}/cancel`, input);
  return data;
}
