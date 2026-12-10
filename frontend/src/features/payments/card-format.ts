import { cardBrandLabels, cardBrandOf, cardBrands, onlyDigits, type CardBrand } from "@viajar/contracts";

export const CARD_MASK = "••••";

export function maskedCard(lastDigits: string, brand?: CardBrand | null): string {
  const masked = `${CARD_MASK} ${lastDigits}`;
  return brand && brand !== "other" ? `${cardBrandLabels[brand]} ${masked}` : masked;
}

export function readCardBrand(value: unknown): CardBrand | null {
  return typeof value === "string" && (cardBrands as readonly string[]).includes(value) ? (value as CardBrand) : null;
}

export function formatCardNumber(value: string): string {
  const digits = onlyDigits(value).slice(0, 19);
  if (cardBrandOf(digits) === "amex") {
    const amex = digits.slice(0, 15);
    return [amex.slice(0, 4), amex.slice(4, 10), amex.slice(10)].filter(Boolean).join(" ");
  }
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatExpiryInput(value: string): string {
  const digits = onlyDigits(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function formatExpiry(expMonth: number, expYear: number): string {
  return `${String(expMonth).padStart(2, "0")}/${String(expYear % 100).padStart(2, "0")}`;
}
