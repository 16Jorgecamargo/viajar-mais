import { format, isValid, parseISO } from "date-fns";

export function isoToLocalInput(value: string | null | undefined): string {
  if (!value) return "";
  const date = parseISO(value);
  return isValid(date) ? format(date, "yyyy-MM-dd'T'HH:mm") : "";
}

export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function centsToReaisInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function parseReaisToCents(value: string): number | null {
  const normalized = value.trim().replace(/\s|R\$/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!normalized) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export function parseInteger(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed : null;
}

export function parseDiscountValue(type: "percent" | "fixed", raw: string): number | null {
  if (type === "percent") {
    const value = parseInteger(raw);
    return value !== null && value >= 1 && value <= 100 ? value : null;
  }
  const cents = parseReaisToCents(raw);
  return cents !== null && cents >= 1 ? cents : null;
}

export function discountValueToInput(type: "percent" | "fixed", value: number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return type === "percent" ? String(value) : centsToReaisInput(value);
}
