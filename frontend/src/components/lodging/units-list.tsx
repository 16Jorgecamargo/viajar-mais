"use client";

import type { PublicUnit } from "@viajar/contracts";
import { BedDouble, CircleAlert, CircleCheck, Minus, Plus, Users } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { AnimatedList } from "@/components/motion/animated-list";
import { DateRangePicker } from "@/components/ui/date-picker";
import { cn } from "@/lib/cn";
import { formatCents, formatShortDate, pluralize, toIsoDate } from "@/lib/format";
import type { StayParams } from "@/features/lodging/keys";

function parseIsoDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const [year = 1970, month = 1, day = 1] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

interface StayControlsProps {
  stay: StayParams;
  onChange: (stay: StayParams) => void;
  pending?: boolean;
}

export function StayControls({ stay, onChange, pending }: StayControlsProps) {
  const today = startOfToday();
  const current: DateRange | undefined = stay.checkIn ? { from: parseIsoDate(stay.checkIn), to: parseIsoDate(stay.checkOut) } : undefined;
  const [draft, setDraft] = useState<DateRange | undefined>(current);
  const [syncedKey, setSyncedKey] = useState(`${stay.checkIn}-${stay.checkOut}`);
  const key = `${stay.checkIn}-${stay.checkOut}`;
  if (syncedKey !== key) {
    setSyncedKey(key);
    setDraft(current);
  }
  const guests = stay.guests ?? 0;

  function changeRange(next: DateRange | undefined) {
    setDraft(next);
    if (!next?.from) onChange({ ...stay, checkIn: undefined, checkOut: undefined });
    else if (next.to && next.to > next.from) onChange({ ...stay, checkIn: toIsoDate(next.from), checkOut: toIsoDate(next.to) });
  }

  return (
    <div className="grid gap-3 rounded-card border border-dashed border-cream-600 bg-cream-100/70 p-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" aria-busy={pending}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="stay-period" className="text-[0.9rem] font-semibold text-forest-900">
          Datas da estadia
        </label>
        <DateRangePicker id="stay-period" value={draft} onChange={changeRange} disabledDays={{ before: today }} fromDate={today} />
      </div>
      <div className="flex flex-col gap-1.5">
        <span id="stay-guests" className="text-[0.9rem] font-semibold text-forest-900">
          Hóspedes
        </span>
        <div role="group" aria-labelledby="stay-guests" className="flex h-12 items-center justify-between rounded-field border border-cream-600/70 bg-cream-50 px-1.5 shadow-[var(--shadow-inset-field)]">
          <button
            type="button"
            aria-label="Menos um hóspede"
            disabled={guests <= 1}
            onClick={() => onChange({ ...stay, guests: Math.max(1, guests - 1) })}
            className="inline-flex size-9 items-center justify-center rounded-full text-forest-900 hover:bg-forest-900/8 disabled:opacity-35"
          >
            <Minus aria-hidden="true" className="size-4" />
          </button>
          <output aria-live="polite" className="font-medium text-forest-900">
            {guests === 0 ? "Quantos?" : pluralize(guests, "hóspede", "hóspedes")}
          </output>
          <button
            type="button"
            aria-label="Mais um hóspede"
            disabled={guests >= 30}
            onClick={() => onChange({ ...stay, guests: Math.min(30, guests + 1) })}
            className="inline-flex size-9 items-center justify-center rounded-full text-forest-900 hover:bg-forest-900/8 disabled:opacity-35"
          >
            <Plus aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function UnitStatus({ unit }: { unit: PublicUnit }) {
  const stay = unit.stay;
  if (!stay) return null;
  if (!stay.fitsGuests) {
    return (
      <p className="inline-flex items-center gap-1.5 text-[0.92rem] font-medium text-warning-800">
        <CircleAlert aria-hidden="true" className="size-4" />
        Comporta até {pluralize(unit.capacity, "hóspede", "hóspedes")}
      </p>
    );
  }
  if (!stay.available) {
    return (
      <p className="inline-flex items-center gap-1.5 text-[0.92rem] font-medium text-danger-700">
        <CircleAlert aria-hidden="true" className="size-4" />
        Sem vaga nessas datas
      </p>
    );
  }
  return (
    <p className="inline-flex items-center gap-1.5 text-[0.92rem] font-medium text-moss-800">
      <CircleCheck aria-hidden="true" className="size-4" />
      {stay.availableUnits === 1 ? "Última unidade livre" : `${stay.availableUnits} unidades livres`}
    </p>
  );
}

export function UnitsList({ units, stay }: { units: PublicUnit[]; stay: StayParams }) {
  const hasPeriod = Boolean(stay.checkIn && stay.checkOut);
  if (units.length === 0) return <p className="text-ink-muted">Esta hospedagem ainda não tem acomodações cadastradas.</p>;
  return (
    <AnimatedList
      items={units}
      getKey={(unit) => unit.id}
      className="flex flex-col gap-3"
      renderItem={(unit) => {
        const unavailable = unit.stay ? !unit.stay.available || !unit.stay.fitsGuests : false;
        return (
          <article className={cn("paper-light flex flex-col gap-4 rounded-card border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:flex-row sm:items-center sm:justify-between", unavailable && "opacity-75")}>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h3 className="font-serif text-[1.25rem] font-bold text-forest-900">{unit.name}</h3>
              {unit.description ? <p className="text-[0.98rem] text-ink-soft">{unit.description}</p> : null}
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-[0.92rem] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Users aria-hidden="true" className="size-4 text-moss-700" />
                  Até {pluralize(unit.capacity, "hóspede", "hóspedes")}
                </span>
                {unit.bedSetup ? (
                  <span className="inline-flex items-center gap-1.5">
                    <BedDouble aria-hidden="true" className="size-4 text-moss-700" />
                    {unit.bedSetup}
                  </span>
                ) : null}
              </p>
              <UnitStatus unit={unit} />
            </div>
            <div className="flex shrink-0 flex-col items-start leading-tight sm:items-end">
              {hasPeriod && unit.stay?.totalCents != null ? (
                <>
                  <span className="text-[0.85rem] text-ink-muted">
                    {pluralize(unit.stay.nights, "noite", "noites")} · {formatShortDate(stay.checkIn ?? "")} a {formatShortDate(stay.checkOut ?? "")}
                  </span>
                  <span className="font-serif text-[1.5rem] font-bold text-terracotta-800">{formatCents(unit.stay.totalCents)}</span>
                  <span className="text-[0.85rem] text-ink-muted">a partir de {formatCents(unit.basePriceCents)} a noite</span>
                </>
              ) : (
                <>
                  <span className="text-[0.85rem] text-ink-muted">A partir de</span>
                  <span className="font-serif text-[1.5rem] font-bold text-terracotta-800">
                    {formatCents(unit.basePriceCents)}
                    <span className="ml-1 font-sans text-[0.9rem] font-normal text-ink-muted">/ noite</span>
                  </span>
                </>
              )}
            </div>
          </article>
        );
      }}
    />
  );
}
