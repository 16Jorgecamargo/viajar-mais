import type { CancellationPolicy, PaymentMethod, PaymentType, ReservationKind } from "@viajar/contracts";
import { isApiError } from "@/lib/api-error";

export const cancellationPolicyMeta: Record<CancellationPolicy, { label: string; description: string }> = {
  flexible: { label: "Flexível", description: "Reembolso integral até 24 horas antes do início. Depois disso, sem reembolso." },
  moderate: { label: "Moderada", description: "Reembolso integral até 5 dias antes do início. Depois disso, reembolso de 50%." },
  strict: { label: "Rígida", description: "Reembolso de 50% até 7 dias antes do início. Depois disso, sem reembolso." },
};

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  demo_card: "Cartão de demonstração",
  demo_pix: "Pix de demonstração",
  demo_boleto: "Boleto de demonstração",
};

export const paymentTypeLabel: Record<PaymentType, string> = {
  charge: "Cobrança",
  refund: "Estorno",
};

export const reservationKindLabel: Record<ReservationKind, string> = {
  lodging: "Hospedagem",
  experience: "Experiência",
};

export function bookingErrorMessage(error: unknown): string {
  if (!isApiError(error)) return "Não foi possível concluir a reserva agora. Tente novamente em instantes.";
  switch (error.code) {
    case "RESERVATION_UNAVAILABLE":
      return "Essa combinação acabou de ficar indisponível. Escolha outras datas ou outra acomodação e tente de novo.";
    case "CAPACITY_EXCEEDED":
      return "Não há vagas suficientes para esse número de pessoas. Reduza a quantidade ou escolha outro horário.";
    case "INVALID_DATE_RANGE":
      return "As datas escolhidas não são válidas. Confira a entrada e a saída.";
    case "COUPON_INVALID":
      return "Esse cupom não vale para esta reserva. Remova-o ou use outro código.";
    case "RESERVATION_EXPIRED":
      return "O prazo desta reserva terminou e as vagas foram liberadas. Faça uma nova reserva.";
    default:
      return error.message;
  }
}
