import { loyaltyTierMultipliers, loyaltyTierThresholds, type DiscountType, type LoyaltyTier } from "@viajar/contracts";
import { formatCents } from "@/lib/format";

export const tierMeta: Record<LoyaltyTier, { label: string; art: string; artClass: string; tagline: string }> = {
  semente: {
    label: "Semente",
    art: "/assets/images/seed-front.webp",
    artClass: "w-12 sm:w-14",
    tagline: "Toda viagem começa pequena.",
  },
  pinhao: {
    label: "Pinhão",
    art: "/assets/images/seed-back.webp",
    artClass: "w-11 sm:w-13",
    tagline: "Já tem pinhão no bolso da jaqueta.",
  },
  araucaria: {
    label: "Araucária",
    art: "/assets/images/journey/landmark-araucaria.webp",
    artClass: "w-20 sm:w-24",
    tagline: "Raízes fundas no Paraná.",
  },
};

export const tierOrder: LoyaltyTier[] = ["semente", "pinhao", "araucaria"];

export function tierThreshold(tier: LoyaltyTier): number {
  return loyaltyTierThresholds[tier];
}

export function tierPerk(tier: LoyaltyTier): string {
  const multiplier = loyaltyTierMultipliers[tier];
  if (multiplier === 1) return "1 ponto a cada R$ 10";
  return `${String(multiplier).replace(".", ",")}× pontos por reserva`;
}

export function discountLabel(type: DiscountType, value: number): string {
  return type === "percent" ? `${value}% de desconto` : `${formatCents(value)} de desconto`;
}
