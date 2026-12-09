const SAO_PAULO_OFFSET = '-03:00';
const DAY_MS = 86_400_000;

const isoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function localToday(now: Date = new Date()): string {
  return isoDateFormatter.format(now);
}

export function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetweenInclusive(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
}

export function datesInRange(from: string, to: string): string[] {
  const total = daysBetweenInclusive(from, to);
  return Array.from({ length: Math.max(0, total) }, (_, index) => addDays(from, index));
}

export function toDbDateTime(date: Date): string {
  return date.toISOString().replace('T', ' ').replace('Z', '');
}

export function localDayStart(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00${SAO_PAULO_OFFSET}`);
}

export function periodBounds(from: string, to: string): { start: string; end: string } {
  return { start: toDbDateTime(localDayStart(from)), end: toDbDateTime(localDayStart(addDays(to, 1))) };
}

export function dbDateTimeToIso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const withZone = /[zZ]|[+-]\d{2}:\d{2}$/.test(normalized) ? normalized : `${normalized}Z`;
  const parsed = new Date(withZone);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function lastMonths(count: number, now: Date = new Date()): string[] {
  const [year, month] = localToday(now).split('-').map(Number);
  return Array.from({ length: count }, (_, index) => {
    const offset = count - 1 - index;
    const date = new Date(Date.UTC(year, month - 1 - offset, 1));
    return date.toISOString().slice(0, 7);
  });
}

export interface OccupancyRanges {
  next30Days: { from: string; to: string };
  last30Days: { from: string; to: string };
}

export function occupancyRanges(today: string): OccupancyRanges {
  return {
    next30Days: { from: today, to: addDays(today, 29) },
    last30Days: { from: addDays(today, -30), to: addDays(today, -1) },
  };
}
