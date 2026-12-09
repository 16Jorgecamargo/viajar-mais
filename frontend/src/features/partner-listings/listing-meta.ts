import type { CancellationPolicy, ListingStatus } from "@viajar/contracts";

export const cancellationPolicyMeta: Record<CancellationPolicy, { label: string; summary: string; detail: string }> = {
  flexible: {
    label: "Flexível",
    summary: "Reembolso integral até 24 horas antes",
    detail: "O hóspede recebe o valor pago de volta se cancelar até 24 horas antes do início. Depois disso, não há reembolso.",
  },
  moderate: {
    label: "Moderada",
    summary: "Integral até 5 dias antes, 50% depois",
    detail: "Reembolso integral até 5 dias antes do início. Cancelamentos mais próximos devolvem metade do valor pago.",
  },
  strict: {
    label: "Rígida",
    summary: "50% até 7 dias antes, depois sem reembolso",
    detail: "Metade do valor volta se o cancelamento acontecer até 7 dias antes do início. Depois disso, não há reembolso.",
  },
};

export const cancellationPolicyOrder: CancellationPolicy[] = ["flexible", "moderate", "strict"];

export const listingStatusExplanation: Record<ListingStatus, { title: string; body: string }> = {
  draft: {
    title: "Rascunho, visível só para você",
    body: "Complete os dados, adicione fotos e envie para análise. A equipe Viajar+ confere o anúncio antes de publicar.",
  },
  pending_review: {
    title: "Em análise pela equipe Viajar+",
    body: "Você pode continuar ajustando dados e fotos. Assim que a análise terminar, você recebe uma notificação.",
  },
  published: {
    title: "Publicado e recebendo reservas",
    body: "O anúncio aparece na busca. Alterações de preço não mudam reservas já confirmadas.",
  },
  rejected: {
    title: "Recusado na análise",
    body: "Veja o motivo, faça os ajustes e envie para análise de novo.",
  },
  suspended: {
    title: "Suspenso pela equipe Viajar+",
    body: "O anúncio está fora da busca e não recebe novas reservas. Fale com a equipe para entender o que precisa mudar.",
  },
};

export function canSubmitListing(status: ListingStatus): boolean {
  return status === "draft" || status === "rejected";
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days} ${days === 1 ? "dia" : "dias"}`);
  if (hours) parts.push(`${hours} h`);
  if (rest) parts.push(`${rest} min`);
  return parts.join(" ");
}
