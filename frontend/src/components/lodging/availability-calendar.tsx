"use client";

import type { AvailabilityDay, PublicUnit } from "@viajar/contracts";
import { addMonths, endOfMonth, format, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { createContext, useContext, useMemo, useState } from "react";
import type { DayButtonProps } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatCents, formatLongDate, toIsoDate } from "@/lib/format";
import { useMediaQuery } from "@/lib/use-media-query";
import { useAvailabilityQuery } from "@/features/lodging/hooks";

const compactCurrency = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function CalendarChevron({ orientation }: { orientation?: "left" | "right" | "up" | "down" }) {
  return orientation === "left" ? <ChevronLeft aria-hidden="true" className="size-5" /> : <ChevronRight aria-hidden="true" className="size-5" />;
}

const DaysContext = createContext<Map<string, AvailabilityDay>>(new Map());

function DayCell({ day, modifiers, className, children, ...buttonProps }: DayButtonProps) {
  const days = useContext(DaysContext);
  const info = days.get(format(day.date, "yyyy-MM-dd"));
  const soldOut = info ? info.closed || info.availableUnits === 0 : false;
  const few = info && !soldOut && info.availableUnits <= Math.max(1, Math.floor(info.totalUnits / 3));
  return (
    <button
      {...buttonProps}
      className={cn(
        className,
        "!size-10 flex-col gap-0 !rounded-sm leading-none sm:!size-[2.9rem]",
        info && !soldOut && !modifiers.selected && "bg-moss-100/70 hover:!bg-moss-200",
        few && !modifiers.selected && "bg-orange-100 hover:!bg-orange-300/40",
        soldOut && "text-ink-muted/60 line-through",
        info?.customPrice && !soldOut && "ring-1 ring-inset ring-orange-300",
      )}
    >
      <span>{children}</span>
      {info && !modifiers.outside ? (
        <span className={cn("mt-0.5 text-[0.68rem] font-medium no-underline", modifiers.selected ? "text-white" : soldOut ? "text-ink-muted/70" : "text-moss-800")}>
          {soldOut ? (info.closed ? "fechado" : "lotado") : compactCurrency.format(info.priceCents / 100)}
        </span>
      ) : null}
    </button>
  );
}

interface AvailabilityCalendarProps {
  slug: string;
  units: PublicUnit[];
}

export function AvailabilityCalendar({ slug, units }: AvailabilityCalendarProps) {
  const wide = useMediaQuery("(min-width: 1280px)");
  const months = wide ? 2 : 1;
  const today = startOfToday();
  const [chosenUnitId, setUnitId] = useState(units[0]?.id);
  const unitId = units.some((entry) => entry.id === chosenUnitId) ? chosenUnitId : units[0]?.id;
  const [month, setMonth] = useState(startOfMonth(today));
  const [picked, setPicked] = useState<Date | undefined>();
  const from = toIsoDate(month < today ? today : month);
  const to = toIsoDate(endOfMonth(addMonths(month, months - 1)));
  const availability = useAvailabilityQuery(slug, unitId, from, to);
  const days = useMemo(() => {
    const map = new Map<string, AvailabilityDay>();
    for (const day of availability.data?.days ?? []) map.set(day.date, day);
    return map;
  }, [availability.data]);
  const pickedInfo = picked ? days.get(toIsoDate(picked)) : undefined;
  const unit = units.find((entry) => entry.id === unitId);

  if (units.length === 0) return <p className="text-ink-muted">Esta hospedagem ainda não tem acomodações disponíveis.</p>;

  return (
    <div className="paper-light flex flex-col gap-4 rounded-card border border-cream-500/80 p-4 shadow-[var(--shadow-paper)] sm:p-6">
      {units.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Escolha a acomodação">
          {units.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={entry.id === unitId}
              onClick={() => {
                setUnitId(entry.id);
                setPicked(undefined);
              }}
              className={cn(
                "h-10 rounded-pill border px-4 text-[0.95rem] font-medium transition-colors",
                entry.id === unitId ? "relief-forest border-forest-900 text-cream-100" : "border-cream-600/70 bg-cream-50 text-ink-soft hover:border-forest-700",
              )}
            >
              {entry.name}
            </button>
          ))}
        </div>
      ) : null}
      <div className="relative">
        {availability.isError ? (
          <QueryError error={availability.error} onRetry={() => availability.refetch()} retrying={availability.isFetching} compact />
        ) : availability.isPending ? (
          <Skeleton className="h-[22rem] w-full rounded-card" />
        ) : (
          <DaysContext.Provider value={days}>
            <div className={cn("flex justify-center transition-opacity", availability.isFetching && "opacity-60")}>
              <Calendar
                mode="single"
                selected={picked}
                onSelect={setPicked}
                month={month}
                onMonthChange={setMonth}
                numberOfMonths={months}
                startMonth={startOfMonth(today)}
                endMonth={addMonths(today, 11)}
                disabled={{ before: today }}
                classNames={{ day: "relative p-px text-center align-middle", weekday: "h-8 w-10 pb-1 text-center text-[0.8rem] font-semibold capitalize text-ink-muted sm:w-[2.9rem]" }}
                components={{
                  DayButton: DayCell,
                  Chevron: CalendarChevron,
                }}
              />
            </div>
          </DaysContext.Provider>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed border-cream-500 pt-3 text-[0.88rem] text-ink-muted">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="size-4 rounded-xs bg-moss-100" />
          Com vaga
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="size-4 rounded-xs bg-orange-100" />
          Últimas unidades
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="size-4 rounded-xs ring-1 ring-inset ring-orange-300" />
          Preço especial
        </span>
        <span>Valores por noite, em reais.</span>
      </div>
      <p className="min-h-6 text-[0.98rem] text-ink-soft" aria-live="polite">
        {picked && pickedInfo ? (
          <>
            <strong className="text-forest-900">{formatLongDate(picked)}</strong>
            {" · "}
            {pickedInfo.closed
              ? "fechado pelo anfitrião"
              : pickedInfo.availableUnits === 0
                ? "todas as unidades reservadas"
                : `${pickedInfo.availableUnits} de ${pickedInfo.totalUnits} ${pickedInfo.totalUnits === 1 ? "unidade livre" : "unidades livres"} · ${formatCents(pickedInfo.priceCents)} a noite`}
            {unit ? ` em ${unit.name}` : ""}
          </>
        ) : (
          "Toque num dia para ver as unidades livres e o preço da noite."
        )}
      </p>
    </div>
  );
}
