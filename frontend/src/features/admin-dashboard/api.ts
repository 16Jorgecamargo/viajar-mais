import type { AdminDashboard } from "@viajar/contracts";
import { http } from "@/lib/http";

export async function fetchAdminDashboard(): Promise<AdminDashboard> {
  const { data } = await http.get<AdminDashboard>("/admin/dashboard");
  return data;
}
