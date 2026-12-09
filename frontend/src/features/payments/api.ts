import type { Paginated, PaymentTransactionView } from "@viajar/contracts";
import { http } from "@/lib/http";
import type { PaymentListParams } from "./keys";

export async function listPayments(params: PaymentListParams): Promise<Paginated<PaymentTransactionView>> {
  const { data } = await http.get<Paginated<PaymentTransactionView>>("/payments", {
    params: {
      page: params.page,
      pageSize: params.pageSize,
      ...(params.type ? { type: params.type } : {}),
      ...(params.status ? { status: params.status } : {}),
    },
  });
  return data;
}
