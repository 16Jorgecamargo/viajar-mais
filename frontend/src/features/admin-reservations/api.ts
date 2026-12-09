import type { Paginated, ReservationSummary } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminReservationListParams } from "./keys";

export async function listAdminReservations(params: AdminReservationListParams): Promise<Paginated<ReservationSummary>> {
  const { data } = await http.get<Paginated<ReservationSummary>>("/admin/reservations", { params });
  return data;
}
