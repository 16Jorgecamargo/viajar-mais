"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listAdminReservations } from "./api";
import { adminReservationKeys, type AdminReservationListParams } from "./keys";

export function useAdminReservationsQuery(params: AdminReservationListParams) {
  return useQuery({ queryKey: adminReservationKeys.list(params), queryFn: () => listAdminReservations(params), placeholderData: keepPreviousData });
}
