import type { CancellationPolicy } from "@viajar/contracts";

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const days = Math.floor(minutes / 1440);
  if (days >= 1 && minutes % 1440 === 0) return days === 1 ? "1 dia" : `${days} dias`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return hours === 1 ? "1 hora" : `${hours} horas`;
  return `${hours}h${String(rest).padStart(2, "0")}`;
}

export interface PolicyExplanation {
  name: string;
  headline: string;
  steps: string[];
}

export const cancellationPolicyText: Record<CancellationPolicy, PolicyExplanation> = {
  flexible: {
    name: "Flexível",
    headline: "Mudou de planos? Cancele até 24 horas antes do início e receba tudo de volta.",
    steps: ["Até 24 horas antes do início: reembolso de 100% do valor pago.", "Com menos de 24 horas: o valor não é devolvido."],
  },
  moderate: {
    name: "Moderada",
    headline: "Cancele até 5 dias antes para receber o valor integral; depois disso, metade volta para você.",
    steps: ["Até 5 dias antes do início: reembolso de 100% do valor pago.", "Com menos de 5 dias: reembolso de 50% do valor pago."],
  },
  strict: {
    name: "Rígida",
    headline: "Esta política devolve metade do valor se você cancelar com pelo menos 7 dias de antecedência.",
    steps: ["Até 7 dias antes do início: reembolso de 50% do valor pago.", "Com menos de 7 dias: o valor não é devolvido."],
  },
};
