"use client";

import type { AvailabilityDay } from "@viajar/contracts";
import { eachDayOfInterval, endOfMonth, format, getDay, parseISO, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Lock } from "lucide-react";
import { cn } from "@/lib/cn";
import { toIsoDate } from "@/lib/format";

const weekdayLabels = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const plainNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const compactCurrency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export interface DateRangeSelection {
  from: string;
  to: string;
}

interface AvailabilityCalendarProps {
  month: Date;
  days: AvailabilityDay[];
  today: string;
  selection: DateRangeSelection | null;
  anchor: string | null;
  loading: boolean;
  onSelectDay: (date: string) => void;
}

export function AvailabilityCalendar({ month, days, today, selection, anchor, loading, onSelectDay }: AvailabilityCalendarProps) {
  const byDate = new Map(days.map((day) => [day.date, day]));
  const monthDays = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const leading = getDay(monthDays[0] ?? month);
  return (
    <div className="flex flex-col gap-2" aria-busy={loading || undefined}>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5" aria-hidden="true">
        {weekdayLabels.map((label) => (
          <span key={label} className="text-center text-[0.82rem] font-semibold uppercase tracking-wide text-ink-muted">
            {label}
          </span>
        ))}
      </div>
      <div role="grid" aria-label={format(month, "MMMM 'de' yyyy", { locale: ptBR })} className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {Array.from({ length: leading }, (_, index) => (
          <span key={`empty-${index}`} aria-hidden="true" />
        ))}
        {monthDays.map((date) => {
          const iso = toIsoDate(date);
          const day = byDate.get(iso);
          const past = iso < today;
          const selected = selection ? iso >= selection.from && iso <= selection.to : anchor === iso;
          const edge = selection ? iso === selection.from || iso === selection.to : anchor === iso;
          const closed = Boolean(day?.closed) && !past;
          const full = day && !day.closed && day.totalUnits > 0 && day.availableUnits === 0;
          const occupancy = day && day.totalUnits > 0 ? day.reservedUnits / day.totalUnits : 0;
          const label = day
            ? `${format(date, "d 'de' MMMM", { locale: ptBR })}: ${past ? "data passada" : closed ? "fechado" : `${day.reservedUnits} de ${day.totalUnits} reservadas`}, diária ${compactCurrency.format(day.priceCents / 100)}${day.customPrice ? ", tarifa especial" : ""}`
            : format(date, "d 'de' MMMM", { locale: ptBR });
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              disabled={past || !day}
              aria-selected={selected}
              aria-label={label}
              onClick={() => onSelectDay(iso)}
              className={cn(
                "relative flex min-h-[4.25rem] flex-col items-stretch gap-0.5 overflow-hidden rounded-[0.7rem] border p-1 text-left transition-[background-color,border-color,box-shadow] sm:min-h-[5.5rem] sm:p-2",
                past || !day ? "cursor-not-allowed border-transparent bg-cream-200/40 text-ink-muted/70" : "border-cream-500/80 bg-cream-50 hover:border-moss-600/70",
                closed && "bg-[repeating-linear-gradient(135deg,var(--color-cream-200),var(--color-cream-200)_6px,var(--color-cream-300)_6px,var(--color-cream-300)_12px)]",
                full && "bg-terracotta-100/70",
                selected && "border-moss-600 bg-moss-100 ring-2 ring-moss-600/40",
                edge && "ring-moss-700",
                loading && "opacity-70",
              )}
            >
              <span className="flex items-center justify-between gap-1">
                <span className={cn("text-[0.95rem] font-semibold tabular-nums", iso === today ? "rounded-xs bg-forest-900 px-1 text-cream-100" : "text-forest-900", (past || !day) && "text-ink-muted")}>
                  {format(date, "d")}
                </span>
                {day?.customPrice && !past ? <span aria-hidden="true" className="size-2 rounded-full bg-orange-500" /> : null}
                {closed ? <Lock aria-hidden="true" className="size-3.5 text-ink-muted" /> : null}
              </span>
              {day && !past ? (
                <>
                  <span className={cn("truncate text-[0.72rem] font-semibold tabular-nums sm:text-[0.85rem]", day.customPrice ? "text-terracotta-700" : "text-ink-soft")}>
                    <span className="sm:hidden">{plainNumber.format(day.priceCents / 100)}</span>
                    <span className="hidden sm:inline">{compactCurrency.format(day.priceCents / 100)}</span>
                  </span>
                  <span className="mt-auto hidden text-[0.78rem] text-ink-muted sm:block">
                    {closed ? "Fechado" : `${day.reservedUnits}/${day.totalUnits} reserv.`}
                  </span>
                  {!closed && day.totalUnits > 0 ? (
                    <span aria-hidden="true" className="mt-auto h-1 overflow-hidden rounded-pill bg-cream-300 sm:mt-0.5">
                      <span className={cn("block h-full rounded-pill", full ? "bg-terracotta-600" : "bg-moss-600")} style={{ width: `${Math.max(occupancy * 100, occupancy > 0 ? 8 : 0)}%` }} />
                    </span>
                  ) : null}
                </>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function monthFromParam(value: string | null, fallback: Date): Date {
  if (value && /^\d{4}-\d{2}$/.test(value)) {
    const parsed = parseISO(`${value}-01`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return startOfMonth(fallback);
}
