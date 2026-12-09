"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAdminDashboard } from "./api";
import { adminDashboardKeys } from "./keys";

export function useAdminDashboardQuery() {
  return useQuery({ queryKey: adminDashboardKeys.summary(), queryFn: fetchAdminDashboard });
}
