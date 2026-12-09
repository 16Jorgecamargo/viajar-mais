import type { StayParams } from "./keys";

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function readStayParams(params: { get(name: string): string | null }): StayParams {
  const checkIn = params.get("checkIn");
  const checkOut = params.get("checkOut");
  const guests = Number(params.get("guests"));
  const validRange = Boolean(checkIn && checkOut && isoDate.test(checkIn) && isoDate.test(checkOut) && checkOut > checkIn);
  return {
    checkIn: validRange && checkIn ? checkIn : undefined,
    checkOut: validRange && checkOut ? checkOut : undefined,
    guests: Number.isInteger(guests) && guests >= 1 && guests <= 30 ? guests : undefined,
  };
}

export function recordReader(record: Record<string, string | string[] | undefined>) {
  return {
    get(name: string): string | null {
      const value = record[name];
      if (Array.isArray(value)) return value[0] ?? null;
      return value ?? null;
    },
  };
}
