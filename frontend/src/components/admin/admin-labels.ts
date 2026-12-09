import type { BadgeTone } from "@/components/ui/badge";
import type { ArticleStatus, CategoryScope, DestinationStatus, DiscountType, PaymentMethod, PaymentType, ReportStatus, ReservationKind, RoleCode, Season, UserStatus } from "@viajar/contracts";
import { formatCents } from "@/lib/format";

export const roleLabels: Record<RoleCode, string> = {
  tourist: "Turista",
  lodging_owner: "Hospedagem",
  experience_provider: "Experiências",
  admin: "Administrador",
};

export const userStatusMeta: Record<UserStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Ativo", tone: "success" },
  suspended: { label: "Suspenso", tone: "danger" },
};

export const reservationKindLabels: Record<ReservationKind, string> = {
  lodging: "Hospedagem",
  experience: "Experiência",
};

export const paymentTypeLabels: Record<PaymentType, string> = {
  charge: "Cobrança",
  refund: "Estorno",
};

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  demo_card: "Cartão (demo)",
  demo_pix: "Pix (demo)",
  demo_boleto: "Boleto (demo)",
};

export const reportStatusMeta: Record<ReportStatus, { label: string; tone: BadgeTone }> = {
  open: { label: "Aberta", tone: "warning" },
  resolved: { label: "Resolvida", tone: "success" },
  dismissed: { label: "Arquivada", tone: "neutral" },
};

export const destinationStatusMeta: Record<DestinationStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: "Rascunho", tone: "neutral" },
  published: { label: "Publicado", tone: "success" },
};

export const articleStatusMeta: Record<ArticleStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: "Rascunho", tone: "neutral" },
  published: { label: "Publicado", tone: "success" },
};

export const categoryScopeLabels: Record<CategoryScope, string> = {
  destination: "Destinos",
  accommodation: "Hospedagens",
  experience: "Experiências",
};

export const seasonLabels: Record<Season, string> = {
  summer: "Verão",
  autumn: "Outono",
  winter: "Inverno",
  spring: "Primavera",
};

export function formatDiscount(type: DiscountType, value: number): string {
  return type === "percent" ? `${value}%` : formatCents(value);
}

export function optionsFrom<Key extends string>(labels: Record<Key, string>): { value: Key; label: string }[] {
  return (Object.keys(labels) as Key[]).map((value) => ({ value, label: labels[value] }));
}

export function optionsFromMeta<Key extends string>(meta: Record<Key, { label: string }>): { value: Key; label: string }[] {
  return (Object.keys(meta) as Key[]).map((value) => ({ value, label: meta[value].label }));
}
