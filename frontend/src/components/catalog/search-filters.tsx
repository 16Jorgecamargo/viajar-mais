"use client";

import type { Region } from "@viajar/contracts";
import { Minus, Plus, Star } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { DatePicker, DateRangePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { toIsoDate } from "@/lib/format";
import { useAmenitiesQuery, useCategoriesQuery } from "@/features/catalog/hooks";
import type { SearchFilters } from "@/features/search/filters";
import { DestinationAutocomplete } from "./destination-autocomplete";
import { RegionMap } from "./region-map";

function parseIsoDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const [year = 1970, month = 1, day = 1] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function FilterGroup({ title, htmlFor, children, aside }: { title: string; htmlFor?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 border-b border-dashed border-cream-500 pb-5 last:border-b-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-[0.95rem] font-semibold text-forest-900">
            {title}
          </label>
        ) : (
          <h3 className="text-[0.95rem] font-semibold text-forest-900">{title}</h3>
        )}
        {aside}
      </div>
      {children}
    </div>
  );
}

function ChoiceChip({ active, onClick, children, label }: { active: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-pill border px-3.5 text-[0.95rem] font-medium transition-[background-color,border-color,color,box-shadow] duration-150",
        active
          ? "relief-forest border-forest-900 text-cream-100 shadow-[0_2px_4px_rgb(6_40_31/0.3)]"
          : "border-cream-600/70 bg-cream-50 text-ink-soft hover:border-forest-700 hover:text-forest-900",
      )}
    >
      {children}
    </button>
  );
}

function GuestsStepper({ value, onChange, label, max }: { value: number | undefined; onChange: (value: number | undefined) => void; label: string; max: number }) {
  const current = value ?? 0;
  return (
    <div className="flex items-center justify-between gap-3 rounded-field border border-cream-600/70 bg-cream-50 px-2 py-1.5 shadow-[var(--shadow-inset-field)]">
      <button
        type="button"
        onClick={() => onChange(current <= 1 ? undefined : current - 1)}
        disabled={current === 0}
        aria-label={`Diminuir ${label.toLowerCase()}`}
        className="inline-flex size-9 items-center justify-center rounded-full text-forest-900 hover:bg-forest-900/8 disabled:opacity-35"
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <output aria-live="polite" className="text-base font-medium text-forest-900">
        {current === 0 ? "Qualquer quantidade" : `${current} ${current === 1 ? "pessoa" : "pessoas"}`}
      </output>
      <button
        type="button"
        onClick={() => onChange(Math.min(current + 1, max))}
        disabled={current >= max}
        aria-label={`Aumentar ${label.toLowerCase()}`}
        className="inline-flex size-9 items-center justify-center rounded-full text-forest-900 hover:bg-forest-900/8 disabled:opacity-35"
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

function centsToReais(value: number | undefined): string {
  return value === undefined ? "" : String(Math.round(value / 100));
}

function reaisToCents(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.round(parsed * 100);
}

function PriceRange({ min, max, onApply, unit }: { min?: number; max?: number; onApply: (min: number | undefined, max: number | undefined) => void; unit: string }) {
  const [draftMin, setDraftMin] = useState(centsToReais(min));
  const [draftMax, setDraftMax] = useState(centsToReais(max));
  const [lastApplied, setLastApplied] = useState({ min, max });
  if (lastApplied.min !== min || lastApplied.max !== max) {
    setLastApplied({ min, max });
    setDraftMin(centsToReais(min));
    setDraftMax(centsToReais(max));
  }
  const minCents = reaisToCents(draftMin);
  const maxCents = reaisToCents(draftMax);
  const invalid = minCents !== undefined && maxCents !== undefined && minCents > maxCents;
  const dirty = minCents !== min || maxCents !== max;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (invalid) return;
    onApply(minCents, maxCents);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2.5" aria-label="Faixa de preço">
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-[0.85rem] text-ink-muted">
          Mínimo (R$)
          <Input inputMode="numeric" value={draftMin} onChange={(event) => setDraftMin(event.target.value.replace(/[^\d]/g, ""))} placeholder="0" aria-invalid={invalid || undefined} />
        </label>
        <label className="flex flex-col gap-1 text-[0.85rem] text-ink-muted">
          Máximo (R$)
          <Input inputMode="numeric" value={draftMax} onChange={(event) => setDraftMax(event.target.value.replace(/[^\d]/g, ""))} placeholder="Sem limite" aria-invalid={invalid || undefined} />
        </label>
      </div>
      <p className={cn("text-[0.85rem]", invalid ? "text-danger-700" : "text-ink-muted")} role={invalid ? "alert" : undefined}>
        {invalid ? "O mínimo precisa ser menor que o máximo." : `Valores ${unit}.`}
      </p>
      {dirty ? (
        <Button type="submit" variant="paper" size="sm" disabled={invalid} className="self-start">
          Aplicar preço
        </Button>
      ) : null}
    </form>
  );
}

const ratingOptions = [3, 4, 5] as const;

interface SearchFiltersPanelProps {
  filters: SearchFilters;
  update: (patch: Partial<SearchFilters>) => void;
  regions: Region[] | undefined;
  regionsLoading: boolean;
  idPrefix: string;
}

export function SearchFiltersPanel({ filters, update, regions, regionsLoading, idPrefix }: SearchFiltersPanelProps) {
  const isExperience = filters.type === "experience";
  const isAccommodation = filters.type === "accommodation";
  const categoryScope = isExperience ? "experience" : "accommodation";
  const categories = useCategoriesQuery(categoryScope, filters.type !== "all");
  const amenities = useAmenitiesQuery(isAccommodation);
  const today = startOfToday();
  const range: DateRange | undefined = filters.checkIn ? { from: parseIsoDate(filters.checkIn), to: parseIsoDate(filters.checkOut) } : undefined;
  const [draftRange, setDraftRange] = useState<DateRange | undefined>(range);
  const [rangeKey, setRangeKey] = useState(`${filters.checkIn}-${filters.checkOut}`);
  const currentKey = `${filters.checkIn}-${filters.checkOut}`;
  if (rangeKey !== currentKey) {
    setRangeKey(currentKey);
    setDraftRange(range);
  }

  function changeRange(next: DateRange | undefined) {
    setDraftRange(next);
    if (!next?.from) {
      update({ checkIn: undefined, checkOut: undefined });
      return;
    }
    if (next.from && next.to && next.to > next.from) update({ checkIn: toIsoDate(next.from), checkOut: toIsoDate(next.to) });
  }

  return (
    <div className="flex flex-col gap-5">
      <FilterGroup
        title="Região"
        aside={
          filters.region ? (
            <button type="button" onClick={() => update({ region: undefined })} className="text-[0.9rem] font-medium text-petrol-700 underline underline-offset-4">
              Todas
            </button>
          ) : null
        }
      >
        {regionsLoading ? (
          <Skeleton className="aspect-[1600/1157] w-full rounded-card" />
        ) : regions && regions.length > 0 ? (
          <>
            <RegionMap regions={regions} selected={filters.region} onSelect={(code) => update({ region: code })} showCaption={false} label="Filtrar por região do Paraná" />
            <label htmlFor={`${idPrefix}-region`} className="sr-only">
              Região
            </label>
            <select
              id={`${idPrefix}-region`}
              value={filters.region ?? ""}
              onChange={(event) => update({ region: event.target.value || undefined })}
              className="h-11 w-full rounded-field border border-cream-600/70 bg-cream-50 px-3 text-base text-ink shadow-[var(--shadow-inset-field)] focus-visible:border-petrol-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-petrol-700/20"
            >
              <option value="">Todas as regiões</option>
              {regions.map((region) => (
                <option key={region.code} value={region.code}>
                  {region.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <p className="text-[0.92rem] text-ink-muted">Não foi possível carregar as regiões.</p>
        )}
      </FilterGroup>

      <FilterGroup title="Destino" htmlFor={`${idPrefix}-destination`}>
        <DestinationAutocomplete id={`${idPrefix}-destination`} value={filters.destination} onChange={(slug) => update({ destination: slug })} />
      </FilterGroup>

      {isExperience ? (
        <FilterGroup title="Data da experiência" htmlFor={`${idPrefix}-date`}>
          <DatePicker
            id={`${idPrefix}-date`}
            value={parseIsoDate(filters.date)}
            onChange={(value) => update({ date: value ? toIsoDate(value) : undefined })}
            disabledDays={{ before: today }}
            fromDate={today}
            placeholder="Qualquer data"
          />
          {filters.date ? (
            <button type="button" onClick={() => update({ date: undefined })} className="self-start text-[0.9rem] font-medium text-petrol-700 underline underline-offset-4">
              Limpar data
            </button>
          ) : (
            <p className="text-[0.85rem] text-ink-muted">Mostramos só experiências com vagas nesse dia.</p>
          )}
        </FilterGroup>
      ) : (
        <FilterGroup title="Período" htmlFor={`${idPrefix}-period`}>
          <DateRangePicker id={`${idPrefix}-period`} value={draftRange} onChange={changeRange} disabledDays={{ before: today }} fromDate={today} placeholder="Entrada e saída" />
          <p className="text-[0.85rem] text-ink-muted">Com datas, você vê só o que tem vaga e o preço total da estadia.</p>
        </FilterGroup>
      )}

      <FilterGroup title={isExperience ? "Participantes" : "Hóspedes"}>
        <GuestsStepper value={filters.guests} onChange={(value) => update({ guests: value })} label={isExperience ? "Participantes" : "Hóspedes"} max={isExperience ? 50 : 30} />
      </FilterGroup>

      {filters.type !== "all" ? (
        <FilterGroup title={isExperience ? "Tipo de experiência" : "Tipo de hospedagem"}>
          {categories.isPending ? (
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-10 w-24 rounded-pill" />
              ))}
            </div>
          ) : categories.isError ? (
            <p className="text-[0.92rem] text-ink-muted">Não foi possível carregar as categorias.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <ChoiceChip active={!filters.category} onClick={() => update({ category: undefined })}>
                Todos
              </ChoiceChip>
              {categories.data.data.map((category) => (
                <ChoiceChip key={category.slug} active={filters.category === category.slug} onClick={() => update({ category: filters.category === category.slug ? undefined : category.slug })}>
                  {category.name}
                </ChoiceChip>
              ))}
            </div>
          )}
        </FilterGroup>
      ) : null}

      <FilterGroup title={isExperience ? "Preço por pessoa" : filters.type === "all" ? "Faixa de preço" : "Preço por noite"}>
        <PriceRange
          min={filters.minPrice}
          max={filters.maxPrice}
          unit={isExperience ? "por participante" : filters.type === "all" ? "por noite ou por pessoa" : "por noite"}
          onApply={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
        />
      </FilterGroup>

      <FilterGroup title="Avaliação mínima">
        <div className="flex flex-wrap gap-2">
          <ChoiceChip active={!filters.minRating} onClick={() => update({ minRating: undefined })}>
            Qualquer
          </ChoiceChip>
          {ratingOptions.map((rating) => (
            <ChoiceChip
              key={rating}
              active={filters.minRating === rating}
              onClick={() => update({ minRating: filters.minRating === rating ? undefined : rating })}
              label={rating === 5 ? "Somente nota 5" : `Nota ${rating} ou mais`}
            >
              <Star aria-hidden="true" className="size-4 fill-orange-500 text-orange-600" />
              {rating === 5 ? "5" : `${rating}+`}
            </ChoiceChip>
          ))}
        </div>
      </FilterGroup>

      {isAccommodation ? (
        <FilterGroup title="Comodidades">
          {amenities.isPending ? (
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-10 w-28 rounded-pill" />
              ))}
            </div>
          ) : amenities.isError ? (
            <p className="text-[0.92rem] text-ink-muted">Não foi possível carregar as comodidades.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {amenities.data.data.map((amenity) => {
                const active = filters.amenities.includes(amenity.slug);
                return (
                  <ChoiceChip
                    key={amenity.slug}
                    active={active}
                    onClick={() => update({ amenities: active ? filters.amenities.filter((slug) => slug !== amenity.slug) : [...filters.amenities, amenity.slug] })}
                  >
                    {amenity.name}
                  </ChoiceChip>
                );
              })}
            </div>
          )}
        </FilterGroup>
      ) : null}
    </div>
  );
}
