"use client";

import type { Region } from "@viajar/contracts";
import { ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useMemo } from "react";
import { RegionMap, type MapPin } from "@/components/catalog/region-map";
import { AnimatedList } from "@/components/motion/animated-list";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { pluralize } from "@/lib/format";
import { pickParam, readPageParam, useQueryState } from "@/lib/use-query-state";
import { useDestinationsQuery, useRegionsQuery } from "@/features/geo/hooks";
import { DestinationCard } from "./destination-card";

const PAGE_SIZE = 12;

function RegionList({ regions, selected, onSelect }: { regions: Region[]; selected?: string; onSelect: (code: string | undefined) => void }) {
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1" aria-label="Regiões turísticas">
      <li>
        <button
          type="button"
          aria-pressed={!selected}
          onClick={() => onSelect(undefined)}
          className={cn(
            "flex w-full items-center justify-between gap-3 rounded-sm px-3 py-2.5 text-left transition-colors",
            !selected ? "relief-forest text-cream-100" : "text-forest-900 hover:bg-forest-900/6",
          )}
        >
          <span className="font-medium">Paraná inteiro</span>
        </button>
      </li>
      {regions.map((region) => {
        const active = region.code === selected;
        return (
          <li key={region.code}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? undefined : region.code)}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-sm px-3 py-2.5 text-left transition-colors",
                active ? "relief-forest text-cream-100" : "text-forest-900 hover:bg-forest-900/6",
              )}
            >
              <span className="flex items-center gap-2.5">
                <span aria-hidden="true" className="size-3 shrink-0 rounded-full border border-cream-50/60" style={{ backgroundColor: region.color }} />
                <span className="font-medium">{region.name}</span>
              </span>
              <span className={cn("text-[0.88rem]", active ? "text-cream-200" : "text-ink-muted")}>{region.destinationCount}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function DestinationsExplorer() {
  const { searchParams, setParams } = useQueryState();
  const regions = useRegionsQuery();
  const regionCodes = useMemo(() => regions.data?.data.map((region) => region.code) ?? [], [regions.data]);
  const selected = regions.data ? pickParam(searchParams.get("regiao"), regionCodes) : (searchParams.get("regiao") ?? undefined);
  const page = readPageParam(searchParams.get("pagina"));
  const destinations = useDestinationsQuery({ region: selected, page, pageSize: PAGE_SIZE });
  const pinsQuery = useDestinationsQuery({ pageSize: 50 });
  const reduceMotion = useReducedMotion();
  const selectedRegion = regions.data?.data.find((region) => region.code === selected);

  const pins: MapPin[] = (pinsQuery.data?.data ?? [])
    .filter((destination) => destination.mapX !== null && destination.mapY !== null)
    .map((destination) => ({
      slug: destination.slug,
      name: destination.name,
      regionCode: destination.region.code,
      x: destination.mapX ?? 0,
      y: destination.mapY ?? 0,
      href: `/destinos/${destination.slug}`,
    }));

  const selectRegion = (code: string | undefined) => setParams({ regiao: code, pagina: null });

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-14 px-5 pb-20 sm:px-8">
      <section aria-labelledby="map-title" className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="paper-light relative rounded-sheet border border-cream-500/80 p-3 shadow-[var(--shadow-paper)] sm:p-6">
          <h2 id="map-title" className="sr-only">
            Mapa das regiões
          </h2>
          {regions.isPending ? (
            <Skeleton className="aspect-[1600/1157] w-full rounded-card" />
          ) : regions.isError ? (
            <QueryError error={regions.error} onRetry={() => regions.refetch()} retrying={regions.isFetching} compact />
          ) : regions.data.data.length === 0 ? (
            <EmptyState art="map" compact title="Nenhuma região cadastrada" />
          ) : (
            <RegionMap regions={regions.data.data} selected={selected} onSelect={selectRegion} pins={pins} />
          )}
          <p className="mt-2 px-1 text-[0.9rem] text-ink-muted">Os pontos laranja são destinos: toque num deles para abrir a página da cidade.</p>
        </div>
        <div className="flex flex-col gap-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selectedRegion?.code ?? "all"}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col gap-3"
            >
              {selectedRegion ? (
                <img
                  src={`/assets/images/journey/region-${selectedRegion.code}.webp`}
                  alt=""
                  aria-hidden="true"
                  className="h-28 w-auto self-start drop-shadow-[0_8px_10px_rgb(48_30_8/0.3)]"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : null}
              <p className="text-[0.85rem] font-semibold uppercase tracking-[0.14em] text-terracotta-700">{selectedRegion ? "Região turística" : "11 regiões turísticas"}</p>
              <h2 className="font-display text-[2rem] leading-tight text-forest-900">{selectedRegion?.name ?? "Paraná inteiro"}</h2>
              <p className="text-[1.02rem] leading-relaxed text-ink-soft">
                {selectedRegion?.description ?? "Do litoral de casario colonial às cataratas do oeste, passando pelos cânions dos Campos Gerais e pelas araucárias do sul."}
              </p>
              {selectedRegion ? (
                <Link href={`/explorar?regiao=${selectedRegion.code}`} className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "self-start")}>
                  Ver hospedagens e experiências
                  <ArrowRight aria-hidden="true" />
                </Link>
              ) : null}
            </motion.div>
          </AnimatePresence>
          {regions.data && regions.data.data.length > 0 ? <RegionList regions={regions.data.data} selected={selected} onSelect={selectRegion} /> : null}
        </div>
      </section>

      <section aria-labelledby="destinations-title" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="destinations-title" className="font-display text-[clamp(1.8rem,3vw,2.4rem)] leading-tight text-forest-900">
              {selectedRegion ? `Destinos em ${selectedRegion.name}` : "Destinos em destaque"}
            </h2>
            {destinations.data ? (
              <p className="text-base text-ink-muted" aria-live="polite">
                {pluralize(destinations.data.meta.total, "destino", "destinos")}
              </p>
            ) : null}
          </div>
        </div>
        {destinations.isPending ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : destinations.isError ? (
          <QueryError error={destinations.error} onRetry={() => destinations.refetch()} retrying={destinations.isFetching} />
        ) : destinations.data.data.length === 0 ? (
          selected ? (
            <EmptyState
              art="capybara"
              title="Nenhum destino publicado nesta região"
              description="Escolha outra região no mapa ou veja o Paraná inteiro."
              action={
                <button type="button" onClick={() => selectRegion(undefined)} className={buttonVariants({ variant: "primary" })}>
                  Ver todas as regiões
                </button>
              }
            />
          ) : (
            <EmptyState art="map" title="Ainda não há destinos publicados" description="Assim que a equipe publicar os primeiros destinos, eles aparecem aqui." />
          )
        ) : (
          <div className={cn("transition-opacity", destinations.isFetching && "opacity-60")}>
            <AnimatedList
              items={destinations.data.data}
              getKey={(destination) => destination.id}
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              renderItem={(destination) => <DestinationCard destination={destination} />}
            />
          </div>
        )}
        {destinations.data ? <Pagination page={page} totalPages={destinations.data.meta.totalPages} onPageChange={(next) => setParams({ pagina: next })} /> : null}
      </section>
    </div>
  );
}
