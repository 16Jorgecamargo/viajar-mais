import { formatDate } from "@/lib/format";

export function itineraryPeriodLabel(startDate: string | null, endDate: string | null): string {
  if (!startDate || !endDate) return "Datas a definir";
  if (startDate === endDate) return formatDate(startDate, "d 'de' MMMM 'de' yyyy");
  const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4);
  return `${formatDate(startDate, sameYear ? "d 'de' MMM" : "d 'de' MMM 'de' yyyy")} – ${formatDate(endDate, "d 'de' MMM 'de' yyyy")}`;
}

export function dayLabel(dayNumber: number, date: string | null): string {
  return date ? `Dia ${dayNumber} · ${formatDate(date, "EEE, d 'de' MMM")}` : `Dia ${dayNumber}`;
}

export function timeRangeLabel(startTime: string | null, endTime: string | null): string | null {
  const start = startTime?.slice(0, 5);
  const end = endTime?.slice(0, 5);
  if (start && end) return `${start} – ${end}`;
  if (start) return `A partir das ${start}`;
  if (end) return `Até ${end}`;
  return null;
}

export function shareUrlFor(slug: string): string {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/roteiros/${slug}`;
}
