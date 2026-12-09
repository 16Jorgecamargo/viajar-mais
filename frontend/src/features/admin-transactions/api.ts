import type { AdminTransaction, Paginated } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminTransactionListParams } from "./keys";

export async function listAdminTransactions(params: AdminTransactionListParams): Promise<Paginated<AdminTransaction>> {
  const { data } = await http.get<Paginated<AdminTransaction>>("/admin/transactions", { params });
  return data;
}
