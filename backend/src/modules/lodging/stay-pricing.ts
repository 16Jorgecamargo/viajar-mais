import { AvailabilityDay, UnitStay } from '@viajar/contracts';
import { addDays, dateRange, stayNights } from '../catalog/calendar';

export const AVAILABILITY_HORIZON_DAYS = 365;

export interface AvailabilitySnapshot {
  date: string;
  totalUnits: number;
  reservedUnits: number;
  priceCents: number | null;
  closed: boolean;
}

export interface PricedUnit {
  capacity: number;
  basePriceCents: number;
}

export interface AvailabilitySeedRow {
  unitId: string;
  date: string;
  totalUnits: number;
  reservedUnits: number;
  priceCents: null;
  closed: boolean;
}

export function buildAvailabilityRows(
  unitId: string,
  quantity: number,
  startDate: string,
  days: number = AVAILABILITY_HORIZON_DAYS,
): AvailabilitySeedRow[] {
  return Array.from({ length: Math.max(0, days) }, (_, offset) => ({
    unitId,
    date: addDays(startDate, offset),
    totalUnits: quantity,
    reservedUnits: 0,
    priceCents: null,
    closed: false,
  }));
}

export function freeUnits(row: AvailabilitySnapshot): number {
  if (row.closed) return 0;
  return Math.max(0, row.totalUnits - row.reservedUnits);
}

export function quoteUnitStay(
  unit: PricedUnit,
  rows: AvailabilitySnapshot[],
  checkIn: string,
  checkOut: string,
  guests?: number,
  quantity = 1,
): UnitStay {
  const nights = stayNights(checkIn, checkOut);
  const byDate = new Map(rows.map((row) => [row.date, row]));
  const fitsGuests = guests === undefined || unit.capacity >= guests;
  let availableUnits = Number.POSITIVE_INFINITY;
  let totalCents: number | null = 0;
  for (const night of nights) {
    const row = byDate.get(night);
    if (!row) {
      availableUnits = 0;
      totalCents = null;
      continue;
    }
    availableUnits = Math.min(availableUnits, freeUnits(row));
    if (totalCents !== null) totalCents += row.priceCents ?? unit.basePriceCents;
  }
  if (nights.length === 0) availableUnits = 0;
  const safeUnits = Number.isFinite(availableUnits) ? availableUnits : 0;
  return {
    available: fitsGuests && nights.length > 0 && safeUnits >= quantity,
    nights: nights.length,
    availableUnits: safeUnits,
    totalCents: totalCents === null ? null : totalCents * quantity,
    fitsGuests,
  };
}

export function buildCalendar(
  unit: PricedUnit,
  rows: AvailabilitySnapshot[],
  from: string,
  to: string,
): AvailabilityDay[] {
  const byDate = new Map(rows.map((row) => [row.date, row]));
  return dateRange(from, to).map((date) => {
    const row = byDate.get(date);
    if (!row) {
      return {
        date,
        availableUnits: 0,
        totalUnits: 0,
        reservedUnits: 0,
        priceCents: unit.basePriceCents,
        customPrice: false,
        closed: true,
      };
    }
    return {
      date,
      availableUnits: freeUnits(row),
      totalUnits: row.totalUnits,
      reservedUnits: row.reservedUnits,
      priceCents: row.priceCents ?? unit.basePriceCents,
      customPrice: row.priceCents !== null,
      closed: Boolean(row.closed),
    };
  });
}
