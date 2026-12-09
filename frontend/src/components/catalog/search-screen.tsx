"use client";

import type { AccommodationCard, ExperienceCard, SearchSort, SearchType } from "@viajar/contracts";
import { searchSorts } from "@viajar/contracts";
import { ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState, type FormEvent, type ReactNode } from "react";
import { AnimatedList } from "@/components/motion/animated-list";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SkeletonCard } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/cn";
import { formatCents, formatShortDate, pluralize } from "@/lib/format";
import { useAmenitiesQuery, useCategoriesQuery } from "@/features/catalog/hooks";
import { useDestinationQuery, useRegionsQuery } from "@/features/geo/hooks";
import { clearedFilters, countActiveFilters, sortLabels, stayQueryString, type SearchFilters, type SearchMode } from "@/features/search/filters";
import { useSearchFilters, useSearchResultsQuery } from "@/features/search/hooks";
import { AccommodationResultCard, ExperienceResultCard } from "./listing-cards";
import { SearchFiltersPanel } from "./search-filters";

const gridClass = "grid gap-5 sm:grid-cols-2 xl:grid-cols-3";

function ResultsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className={gridClass} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}

function SearchBox({ value, onSubmit, placeholder }: { value: string | undefined; onSubmit: (value: string | undefined) => void; placeholder: string }) {
  const [draft, setDraft] = useState(value ?? "");
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setDraft(value ?? "");
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit(draft.trim() || undefined);
  }
  return (
    <form role="search" onSubmit={submit} className="flex min-w-0 flex-1 gap-2">
      <label htmlFor="catalog-search" className="sr-only">
        Buscar pelo nome
      </label>
      <div className="min-w-0 flex-1">
        <Input id="catalog-search" type="search" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={placeholder} leading={<Search aria-hidden="true" />} maxLength={120} />
      </div>
      <Button type="submit" variant="secondary" className="h-12 px-5">
        Buscar
      </Button>
    </form>
  );
}

function SortControl({ value, onChange }: { value: SearchSort; onChange: (value: SearchSort) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span id="catalog-sort-label" className="hidden text-[0.95rem] text-ink-muted sm:inline">
        Ordenar por
      </span>
      <Select value={value} onValueChange={(next) => onChange(next as SearchSort)}>
        <SelectTrigger aria-labelledby="catalog-sort-label" aria-label="Ordenar resultados" className="h-11 w-[12.5rem]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {searchSorts.map((sort) => (
            <SelectItem key={sort} value={sort}>
              {sortLabels[sort]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface Chip {
  key: string;
  label: string;
  clear: Partial<SearchFilters>;
}

function useFilterChips(filters: SearchFilters): Chip[] {
  const destination = useDestinationQuery(filters.destination ?? "", undefined, Boolean(filters.destination));
  const regions = useRegionsQuery();
  const categories = useCategoriesQuery(filters.type === "experience" ? "experience" : "accommodation", Boolean(filters.category));
  const amenities = useAmenitiesQuery(filters.amenities.length > 0);
  const chips: Chip[] = [];
  if (filters.q) chips.push({ key: "q", label: `“${filters.q}”`, clear: { q: undefined } });
  if (filters.region) {
    const name = regions.data?.data.find((region) => region.code === filters.region)?.name ?? filters.region;
    chips.push({ key: "region", label: `Região: ${name}`, clear: { region: undefined } });
  }
  if (filters.destination) chips.push({ key: "destination", label: destination.data?.name ?? filters.destination, clear: { destination: undefined } });
  if (filters.checkIn && filters.checkOut)
    chips.push({ key: "period", label: `${formatShortDate(filters.checkIn)} – ${formatShortDate(filters.checkOut)}`, clear: { checkIn: undefined, checkOut: undefined } });
  if (filters.date) chips.push({ key: "date", label: formatShortDate(filters.date), clear: { date: undefined } });
  if (filters.guests) chips.push({ key: "guests", label: pluralize(filters.guests, "pessoa", "pessoas"), clear: { guests: undefined } });
  if (filters.category) {
    const name = categories.data?.data.find((category) => category.slug === filters.category)?.name ?? filters.category;
    chips.push({ key: "category", label: name, clear: { category: undefined } });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const label =
      filters.minPrice !== undefined && filters.maxPrice !== undefined
        ? `${formatCents(filters.minPrice)} a ${formatCents(filters.maxPrice)}`
        : filters.minPrice !== undefined
          ? `A partir de ${formatCents(filters.minPrice)}`
          : `Até ${formatCents(filters.maxPrice ?? 0)}`;
    chips.push({ key: "price", label, clear: { minPrice: undefined, maxPrice: undefined } });
  }
  if (filters.minRating) chips.push({ key: "rating", label: filters.minRating === 5 ? "Nota 5" : `Nota ${filters.minRating}+`, clear: { minRating: undefined } });
  for (const slug of filters.amenities) {
    const name = amenities.data?.data.find((amenity) => amenity.slug === slug)?.name ?? slug;
    chips.push({ key: `amenity-${slug}`, label: name, clear: { amenities: filters.amenities.filter((value) => value !== slug) } });
  }
  return chips;
}

function ActiveFilters({ filters, update, onClear }: { filters: SearchFilters; update: (patch: Partial<SearchFilters>) => void; onClear: () => void }) {
  const chips = useFilterChips(filters);
  const reduceMotion = useReducedMotion();
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Filtros aplicados">
      {chips.map((chip) => (
        <motion.button
          layout={!reduceMotion}
          key={chip.key}
          type="button"
          onClick={() => update(chip.clear)}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-orange-300 bg-orange-100 pl-3.5 pr-2 text-[0.92rem] font-medium text-terracotta-900 transition-colors hover:border-terracotta-700"
          aria-label={`Remover filtro ${chip.label}`}
        >
          {chip.label}
          <X aria-hidden="true" className="size-4" />
        </motion.button>
      ))}
      <button type="button" onClick={onClear} className="ml-1 h-9 rounded-pill px-2 text-[0.92rem] font-semibold text-petrol-700 underline underline-offset-4 hover:text-petrol-800">
        Limpar filtros
      </button>
    </div>
  );
}

function SectionTitle({ title, count, action }: { title: string; count: number; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <h2 className="font-serif text-[1.6rem] font-bold leading-tight text-forest-900">
        {title}
        <span className="ml-2 align-middle font-sans text-base font-medium text-ink-muted">{count}</span>
      </h2>
      {action}
    </div>
  );
}

function AccommodationGrid({ items, stayQuery }: { items: AccommodationCard[]; stayQuery: string }) {
  return <AnimatedList items={items} getKey={(item) => item.id} className={gridClass} renderItem={(item) => <AccommodationResultCard item={item} stayQuery={stayQuery} />} />;
}

function ExperienceGrid({ items }: { items: ExperienceCard[] }) {
  return <AnimatedList items={items} getKey={(item) => item.id} className={gridClass} renderItem={(item) => <ExperienceResultCard item={item} />} />;
}

const placeholders: Record<SearchType, string> = {
  all: "Busque por chalé, rafting, Morretes…",
  accommodation: "Busque pelo nome da hospedagem",
  experience: "Busque pelo nome da experiência",
};

const emptyCatalog: Record<SearchType, { title: string; description: string }> = {
  all: { title: "O catálogo ainda está sendo montado", description: "Assim que os parceiros publicarem hospedagens e experiências, elas aparecem aqui." },
  accommodation: { title: "Ainda não há hospedagens publicadas", description: "Assim que um parceiro publicar a primeira hospedagem, ela aparece aqui." },
  experience: { title: "Ainda não há experiências publicadas", description: "Assim que um parceiro publicar a primeira experiência, ela aparece aqui." },
};

export function SearchScreen({ mode }: { mode: SearchMode }) {
  const { filters, update, replace } = useSearchFilters(mode);
  const results = useSearchResultsQuery(filters);
  const regions = useRegionsQuery();
  const [sheetOpen, setSheetOpen] = useState(false);
  const activeCount = countActiveFilters(filters);
  const clearAll = () => replace(clearedFilters(filters));
  const stayQuery = stayQueryString(filters);
  const data = results.data;
  const accommodations = data?.accommodations?.data ?? [];
  const experiences = data?.experiences?.data ?? [];
  const total = (data?.totals.accommodations ?? 0) + (data?.totals.experiences ?? 0);
  const totalPages = Math.max(data?.accommodations?.meta.totalPages ?? 0, data?.experiences?.meta.totalPages ?? 0);

  const panel = (prefix: string) => (
    <SearchFiltersPanel filters={filters} update={update} regions={regions.data?.data} regionsLoading={regions.isPending} idPrefix={prefix} />
  );

  let body: ReactNode;
  if (results.isPending) {
    body = <ResultsSkeleton />;
  } else if (results.isError && !data) {
    body = <QueryError error={results.error} onRetry={() => results.refetch()} retrying={results.isFetching} />;
  } else if (total === 0) {
    body =
      activeCount > 0 ? (
        <EmptyState
          art="capybara"
          title="Nada por aqui com esses filtros"
          description="Tente outras datas, uma região vizinha ou tire algum filtro para ver mais opções."
          action={
            <Button variant="primary" onClick={clearAll}>
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <EmptyState art="map" title={emptyCatalog[filters.type].title} description={emptyCatalog[filters.type].description} />
      );
  } else if (filters.type === "all") {
    body = (
      <div className="flex flex-col gap-12">
        {accommodations.length > 0 ? (
          <section aria-labelledby="results-stays">
            <div id="results-stays">
              <SectionTitle
                title="Hospedagens"
                count={data?.totals.accommodations ?? 0}
                action={
                  <Button variant="link" onClick={() => update({ type: "accommodation" })}>
                    Ver só hospedagens
                    <ArrowRight aria-hidden="true" />
                  </Button>
                }
              />
            </div>
            <AccommodationGrid items={accommodations} stayQuery={stayQuery} />
          </section>
        ) : null}
        {experiences.length > 0 ? (
          <section aria-labelledby="results-experiences">
            <div id="results-experiences">
              <SectionTitle
                title="Experiências"
                count={data?.totals.experiences ?? 0}
                action={
                  <Button variant="link" onClick={() => update({ type: "experience" })}>
                    Ver só experiências
                    <ArrowRight aria-hidden="true" />
                  </Button>
                }
              />
            </div>
            <ExperienceGrid items={experiences} />
          </section>
        ) : null}
      </div>
    );
  } else if (filters.type === "accommodation") {
    body = <AccommodationGrid items={accommodations} stayQuery={stayQuery} />;
  } else {
    body = <ExperienceGrid items={experiences} />;
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-20 sm:px-8 lg:grid-cols-[19.5rem_minmax(0,1fr)]">
      <aside aria-label="Filtros" className="hidden lg:block">
        <div className="paper-light sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-card border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] scrollbar-thin">
          <h2 className="mb-4 font-serif text-xl font-bold text-forest-900">Refine a busca</h2>
          {panel("desktop")}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBox value={filters.q} onSubmit={(q) => update({ q })} placeholder={placeholders[filters.type]} />
            <div className="flex items-center justify-between gap-3">
              <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="paper" className="h-11 lg:hidden">
                    <SlidersHorizontal aria-hidden="true" />
                    Filtros
                    {activeCount > 0 ? <span className="rounded-pill bg-terracotta-700 px-2 text-[0.8rem] font-semibold text-white">{activeCount}</span> : null}
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom" className="flex flex-col">
                  <div className="border-b border-dashed border-cream-500 px-5 pb-3 pt-5">
                    <SheetTitle className="font-serif text-xl font-bold text-forest-900">Filtros</SheetTitle>
                    <SheetDescription className="text-[0.92rem] text-ink-muted">Os resultados se atualizam a cada escolha.</SheetDescription>
                  </div>
                  <div className="flex-1 overflow-y-auto px-5 py-5">{panel("mobile")}</div>
                  <div className="flex items-center justify-between gap-3 border-t border-dashed border-cream-500 px-5 py-4">
                    <Button variant="ghost" onClick={clearAll} disabled={activeCount === 0}>
                      Limpar
                    </Button>
                    <Button variant="primary" onClick={() => setSheetOpen(false)}>
                      {results.isFetching ? "Atualizando…" : `Ver ${pluralize(total, "resultado", "resultados")}`}
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
              <div className="lg:hidden">
                <SortControl value={filters.sort} onChange={(sort) => update({ sort })} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {mode === "all" ? (
              <Tabs value={filters.type} onValueChange={(value) => update({ type: value as SearchType, category: undefined, amenities: [], date: undefined })}>
                <TabsList aria-label="Tipo de resultado">
                  <TabsTrigger value="all">Tudo</TabsTrigger>
                  <TabsTrigger value="accommodation">Hospedagens</TabsTrigger>
                  <TabsTrigger value="experience">Experiências</TabsTrigger>
                </TabsList>
              </Tabs>
            ) : (
              <p className="text-base text-ink-soft" aria-live="polite">
                {results.isPending ? "Buscando…" : pluralize(total, filters.type === "accommodation" ? "hospedagem encontrada" : "experiência encontrada", filters.type === "accommodation" ? "hospedagens encontradas" : "experiências encontradas")}
              </p>
            )}
            <div className="hidden lg:block">
              <SortControl value={filters.sort} onChange={(sort) => update({ sort })} />
            </div>
          </div>
          {mode === "all" && !results.isPending ? (
            <p className="text-base text-ink-soft" aria-live="polite">
              {pluralize(data?.totals.accommodations ?? 0, "hospedagem", "hospedagens")} e {pluralize(data?.totals.experiences ?? 0, "experiência", "experiências")}
            </p>
          ) : null}
          <ActiveFilters filters={filters} update={update} onClear={clearAll} />
        </div>

        <div className={cn("transition-opacity duration-200", results.isFetching && !results.isPending && "opacity-60")} aria-busy={results.isFetching}>
          {body}
        </div>

        {totalPages > 1 && total > 0 ? <Pagination page={filters.page} totalPages={totalPages} onPageChange={(page) => update({ page })} className="mt-4" /> : null}
      </div>
    </div>
  );
}
