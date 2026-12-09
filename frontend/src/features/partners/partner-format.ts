import type { PartnerKind, PartnerStatus } from "@viajar/contracts";
import type { BadgeTone } from "@/components/ui/badge";

export function formatPartnerDocument(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
  }
  return digits
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

export function documentKindLabel(raw: string): string {
  return raw.replace(/\D/g, "").length > 11 ? "CNPJ" : "CPF";
}

export const partnerKindLabels: Record<PartnerKind, string> = {
  lodging: "Hospedagem",
  experience: "Experiências",
};

export const partnerStatusMeta: Record<PartnerStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Em análise", tone: "warning" },
  approved: { label: "Aprovada", tone: "success" },
  rejected: { label: "Recusada", tone: "danger" },
  suspended: { label: "Suspensa", tone: "neutral" },
};
