import { CancellationPolicy, DiscountType } from '@viajar/contracts';

export const PAYMENT_WINDOW_MINUTES = 15;
export const MAX_NIGHTS = 30;
export const PLATFORM_TIME_ZONE = 'America/Sao_Paulo';
export const PLATFORM_UTC_OFFSET = '-03:00';

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

export interface NightPrice {
  date: string;
  priceCents: number;
}

export interface PricedLine {
  label: string;
  nights: number | null;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface CouponRules {
  active: boolean;
  discountType: string;
  discountValue: number;
  minTotalCents: number;
  validFrom: Date | null;
  validUntil: Date | null;
  maxUses: number | null;
  maxUsesPerUser: number | null;
  usedCount: number;
  userId: string | null;
}

export interface RefundDecision {
  percent: number;
  refundCents: number;
  explanation: string;
}

export function localDate(instant: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PLATFORM_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

export function localTime(instant: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: PLATFORM_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(instant);
}

export function addDays(date: string, days: number): string {
  const base = new Date(`${date}T00:00:00Z`);
  return new Date(base.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / DAY_MS);
}

export function enumerateNights(checkIn: string, checkOut: string): string[] {
  const total = nightsBetween(checkIn, checkOut);
  return Array.from({ length: Math.max(0, total) }, (_value, index) => addDays(checkIn, index));
}

export function instantAt(date: string, time: string): Date {
  return new Date(`${date}T${time}:00${PLATFORM_UTC_OFFSET}`);
}

export function formatDayMonth(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

export function formatCents(cents: number): string {
  return `R$ ${(cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function pluralNights(nights: number): string {
  return nights === 1 ? '1 noite' : `${nights} noites`;
}

export function buildLodgingLines(unitName: string, nights: NightPrice[], quantity: number): PricedLine[] {
  const groups = new Map<number, number>();
  for (const night of nights) groups.set(night.priceCents, (groups.get(night.priceCents) ?? 0) + 1);
  return [...groups.entries()].map(([priceCents, count]) => ({
    label: `${unitName} · ${pluralNights(count)}${quantity > 1 ? ` · ${quantity} unidades` : ''}`,
    nights: count,
    quantity,
    unitPriceCents: priceCents,
    lineTotalCents: priceCents * count * quantity,
  }));
}

export function buildExperienceLine(label: string, priceCents: number, participants: number): PricedLine {
  return {
    label,
    nights: null,
    quantity: participants,
    unitPriceCents: priceCents,
    lineTotalCents: priceCents * participants,
  };
}

export function sumLines(lines: PricedLine[]): number {
  return lines.reduce((total, line) => total + line.lineTotalCents, 0);
}

export function couponError(
  coupon: CouponRules | null,
  userId: string,
  subtotalCents: number,
  now: Date,
  options: { alreadyHeld?: boolean; userUses?: number } = {},
): string | null {
  if (!coupon || !coupon.active) return 'Cupom inválido ou inativo.';
  if (coupon.userId && coupon.userId !== userId) return 'Este cupom não está disponível para a sua conta.';
  if (coupon.validFrom && new Date(coupon.validFrom).getTime() > now.getTime()) return 'Este cupom ainda não está valendo.';
  if (coupon.validUntil && new Date(coupon.validUntil).getTime() < now.getTime()) return 'Este cupom expirou.';
  if (!options.alreadyHeld && coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return 'Este cupom já atingiu o limite de usos.';
  }
  if (!options.alreadyHeld && coupon.maxUsesPerUser !== null && (options.userUses ?? 0) >= coupon.maxUsesPerUser) {
    return coupon.maxUsesPerUser === 1
      ? 'Você já usou este cupom. Ele vale uma vez por pessoa.'
      : `Você já usou este cupom ${coupon.maxUsesPerUser} vezes, o limite por pessoa.`;
  }
  if (subtotalCents < coupon.minTotalCents) {
    return `Este cupom vale para compras a partir de ${formatCents(coupon.minTotalCents)}.`;
  }
  return null;
}

export function discountFor(discountType: DiscountType | string, discountValue: number, subtotalCents: number): number {
  const raw = discountType === 'percent' ? Math.floor((subtotalCents * discountValue) / 100) : discountValue;
  return Math.max(0, Math.min(raw, subtotalCents));
}

export function refundDecision(
  policy: CancellationPolicy,
  paidCents: number,
  startsAt: Date,
  now: Date,
): RefundDecision {
  const hoursBefore = (startsAt.getTime() - now.getTime()) / HOUR_MS;
  let percent: number;
  let explanation: string;
  if (policy === 'flexible') {
    percent = hoursBefore >= 24 ? 100 : 0;
    explanation =
      percent === 100
        ? 'Política flexível: reembolso integral até 24 horas antes do início.'
        : 'Política flexível: faltam menos de 24 horas para o início, por isso não há reembolso.';
  } else if (policy === 'moderate') {
    percent = hoursBefore >= 5 * 24 ? 100 : 50;
    explanation =
      percent === 100
        ? 'Política moderada: reembolso integral até 5 dias antes do início.'
        : 'Política moderada: faltam menos de 5 dias para o início, por isso o reembolso é de 50%.';
  } else {
    percent = hoursBefore >= 7 * 24 ? 50 : 0;
    explanation =
      percent === 50
        ? 'Política rígida: reembolso de 50% até 7 dias antes do início.'
        : 'Política rígida: faltam menos de 7 dias para o início, por isso não há reembolso.';
  }
  if (paidCents <= 0) {
    return { percent: 0, refundCents: 0, explanation: 'Nenhum valor foi pago, então não há reembolso.' };
  }
  return { percent, refundCents: Math.floor((paidCents * percent) / 100), explanation };
}

const codeAlphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function randomCode(length: number, random: (max: number) => number): string {
  return Array.from({ length }, () => codeAlphabet[random(codeAlphabet.length)]).join('');
}

export const RECEIPT_DISCLAIMER =
  'Este comprovante registra a reserva na plataforma Viajar+ e não é nota fiscal nem comprovante bancário.';

export const policyDescriptions: Record<CancellationPolicy, string> = {
  flexible: 'Flexível: reembolso integral até 24 horas antes do início.',
  moderate: 'Moderada: reembolso integral até 5 dias antes do início; 50% depois disso.',
  strict: 'Rígida: reembolso de 50% até 7 dias antes do início; sem reembolso depois disso.',
};

export const paymentMethodLabels: Record<string, string> = {
  demo_card: 'Cartão de demonstração',
  demo_pix: 'Pix de demonstração',
  demo_boleto: 'Boleto de demonstração',
};
