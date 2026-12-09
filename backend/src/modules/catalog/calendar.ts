const SAO_PAULO_OFFSET = '-03:00';
const DAY_MS = 86_400_000;

export function todayInSaoPaulo(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

export function dateRange(from: string, toInclusive: string): string[] {
  const total = daysBetween(from, toInclusive);
  return Array.from({ length: Math.max(0, total + 1) }, (_, offset) => addDays(from, offset));
}

export function stayNights(checkIn: string, checkOut: string): string[] {
  return dateRange(checkIn, addDays(checkOut, -1));
}

export function weekdayOf(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00Z`).getUTCDay();
}

export function saoPauloInstant(isoDate: string, time: string): Date {
  return new Date(`${isoDate}T${time}:00${SAO_PAULO_OFFSET}`);
}

export function saoPauloDayBounds(isoDate: string): { start: Date; end: Date } {
  const start = saoPauloInstant(isoDate, '00:00');
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

export function toSqlDateTime(date: Date): string {
  return date.toISOString().replace('T', ' ').replace('Z', '');
}

export function fromSqlDateTime(value: string | Date): Date {
  if (value instanceof Date) return value;
  return new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
}

export function toIso(value: string | Date): string {
  return fromSqlDateTime(value).toISOString();
}
