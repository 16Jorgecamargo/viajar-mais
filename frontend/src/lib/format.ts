import { format, formatDistanceToNow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numberFormatter = new Intl.NumberFormat("pt-BR");

export function formatCents(cents: number): string {
  return currencyFormatter.format(cents / 100);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

function toDate(value: Date | string): Date {
  if (value instanceof Date) return value;
  return parseISO(value);
}

export function formatDate(value: Date | string, pattern = "dd/MM/yyyy"): string {
  return format(toDate(value), pattern, { locale: ptBR });
}

export function formatLongDate(value: Date | string): string {
  return format(toDate(value), "d 'de' MMMM 'de' yyyy", { locale: ptBR });
}

export function formatShortDate(value: Date | string): string {
  return format(toDate(value), "d MMM", { locale: ptBR });
}

export function formatDateTime(value: Date | string): string {
  return format(toDate(value), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

export function formatRelative(value: Date | string): string {
  return formatDistanceToNow(toDate(value), { addSuffix: true, locale: ptBR });
}

export function toIsoDate(value: Date): string {
  return format(value, "yyyy-MM-dd");
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}
