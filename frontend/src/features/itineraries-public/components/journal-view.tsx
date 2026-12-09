"use client";

import type { ItineraryDay, ItineraryItem, PublicItinerary } from "@viajar/contracts";
import { ArrowRight, BedDouble, CalendarDays, Clock3, MapPin, NotebookPen, Tent } from "lucide-react";
import Link from "next/link";
import { artAssets } from "@/components/art/assets";
import { GralhaFlight } from "@/components/art/gralha-flight";
import { PaperWave } from "@/components/art/paper-wave";
import { Breadcrumbs, Paragraphs } from "@/components/catalog/detail-blocks";
import { Reveal } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { isApiError } from "@/lib/api-error";
import { formatCents, formatDate, formatShortDate, pluralize } from "@/lib/format";
import { usePublicItineraryQuery } from "../hooks";

function timeRange(item: ItineraryItem): string | null {
  if (item.startTime && item.endTime) return `${item.startTime} – ${item.endTime}`;
  return item.startTime ?? null;
}

function ServiceStop({ item }: { item: ItineraryItem }) {
  const target = item.target;
  if (!target) return null;
  const href = target.target === "accommodation" ? `/hospedagens/${target.slug}` : `/experiencias/${target.slug}`;
  const Icon = target.target === "accommodation" ? BedDouble : Tent;
  return (
    <div className="paper-light group relative flex gap-3 overflow-hidden rounded-card border border-cream-500/80 p-3 sm:gap-4 shadow-[var(--shadow-paper)] transition-shadow hover:shadow-[var(--shadow-lift)]">
      {target.coverImage ? (
        <img src={target.coverImage} alt={target.coverAlt ?? ""} className="size-[4.5rem] shrink-0 rounded-sm object-cover sm:size-28" />
      ) : (
        <span className="grid size-[4.5rem] shrink-0 place-items-center rounded-sm bg-cream-300 text-moss-700 sm:size-28">
          <Icon aria-hidden="true" className="size-8" />
        </span>
      )}
      <div className="flex min-w-0 flex-col gap-1 py-1">
        <p className="flex flex-wrap items-center gap-x-1.5 text-[0.82rem] font-semibold uppercase tracking-wide text-moss-800">
          <Icon aria-hidden="true" className="size-3.5 shrink-0" />
          {target.target === "accommodation" ? "Hospedagem" : "Experiência"}
          {timeRange(item) ? <span className="whitespace-nowrap font-medium normal-case tracking-normal text-ink-muted">· {timeRange(item)}</span> : null}
        </p>
        <h4 className="font-serif text-[1.15rem] font-bold leading-snug text-forest-900">
          <Link href={href} className="outline-none after:absolute after:inset-0 focus-visible:after:outline focus-visible:after:outline-3 focus-visible:after:outline-petrol-700">
            {target.name}
          </Link>
        </h4>
        <p className="inline-flex items-center gap-1 text-[0.9rem] text-ink-muted">
          <MapPin aria-hidden="true" className="size-3.5" />
          {target.destination.name}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 text-[0.9rem]">
          {target.ratingCount > 0 ? <RatingStars value={target.ratingAvg} count={target.ratingCount} /> : null}
          {target.fromPriceCents !== null ? <span className="font-semibold text-terracotta-800">a partir de {formatCents(target.fromPriceCents)}</span> : null}
        </div>
        {item.note ? <p className="font-serif text-[0.98rem] italic text-ink-soft">“{item.note}”</p> : null}
      </div>
    </div>
  );
}

function NoteStop({ item }: { item: ItineraryItem }) {
  return (
    <div className="relative rotate-[-0.4deg] rounded-sm border border-orange-300/70 bg-orange-100/60 px-4 py-3 shadow-[0_2px_4px_rgb(84_52_14/0.12)]">
      <p className="mb-1 inline-flex items-center gap-1.5 text-[0.82rem] font-semibold uppercase tracking-wide text-terracotta-800">
        <NotebookPen aria-hidden="true" className="size-3.5" />
        Anotação
        {timeRange(item) ? <span className="font-medium normal-case tracking-normal text-ink-muted">· {timeRange(item)}</span> : null}
      </p>
      <p className="whitespace-pre-line font-serif text-[1.05rem] italic leading-snug text-forest-800">{item.note}</p>
    </div>
  );
}

function DayEntry({ day, last }: { day: ItineraryDay; last: boolean }) {
  const items = [...day.items].sort((a, b) => a.position - b.position);
  return (
    <Reveal as="li" className="relative grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-6">
      <div className="relative flex flex-col items-center">
        <span className="relief-clay z-10 grid size-14 place-items-center rounded-full text-white shadow-[var(--shadow-bevel-clay),0_4px_8px_rgb(96_40_6/0.35)] sm:size-16">
          <span className="flex flex-col items-center leading-none">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider">Dia</span>
            <span className="font-display text-[1.6rem]">{day.dayNumber}</span>
          </span>
        </span>
        {last ? null : <span aria-hidden="true" className="absolute bottom-[-2.5rem] top-14 border-l-[3px] border-dotted border-terracotta-600/45 sm:top-16" />}
      </div>
      <div className="flex flex-col gap-3 pb-10">
        <div className="pt-2">
          <h3 className="font-display text-[1.5rem] leading-tight text-forest-900">{day.title ?? `Dia ${day.dayNumber}`}</h3>
          {day.date ? <p className="text-[0.95rem] text-ink-muted first-letter:uppercase">{formatDate(day.date, "EEEE, d 'de' MMMM")}</p> : null}
        </div>
        {items.length === 0 ? (
          <p className="font-serif italic text-ink-muted">Dia livre, sem paradas marcadas.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <li key={item.id}>{item.kind === "note" ? <NoteStop item={item} /> : <ServiceStop item={item} />}</li>
            ))}
          </ul>
        )}
      </div>
    </Reveal>
  );
}

function JournalBody({ itinerary }: { itinerary: PublicItinerary }) {
  const days = [...itinerary.days].sort((a, b) => a.dayNumber - b.dayNumber);
  const stops = days.reduce((total, day) => total + day.items.length, 0);
  return (
    <>
      <header className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-20 bg-gradient-to-b from-[#f9d7ac] via-orange-100 to-cream-200" aria-hidden="true" />
        <img src={artAssets.duskRange} alt="" aria-hidden="true" className="pointer-events-none absolute bottom-6 left-1/2 -z-10 w-full min-w-[56rem] max-w-none -translate-x-1/2 opacity-70" />
        <img src={artAssets.train} alt="" aria-hidden="true" className="pointer-events-none absolute bottom-10 right-[4%] -z-10 hidden w-72 drop-shadow-[0_8px_10px_rgb(20_30_10/0.35)] lg:block" />
        <GralhaFlight className="absolute right-[30%] top-8 hidden w-20 lg:block" />
        <div className="mx-auto flex max-w-4xl flex-col gap-4 px-5 pb-[clamp(10rem,17vw,15rem)] pt-8 sm:px-8 md:pt-12">
          <Breadcrumbs items={[{ href: "/roteiros", label: "Roteiros" }, { label: itinerary.title }]} />
          <p className="text-[0.9rem] font-semibold uppercase tracking-[0.14em] text-terracotta-700">Diário de viagem de {itinerary.authorFirstName}</p>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.04] text-forest-900">{itinerary.title}</h1>
          <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-ink-soft">
            {itinerary.destination ? (
              <Link href={`/destinos/${itinerary.destination.slug}`} className="inline-flex items-center gap-1.5 font-medium text-terracotta-800 underline-offset-4 hover:underline">
                <MapPin aria-hidden="true" className="size-4" />
                {itinerary.destination.name}
              </Link>
            ) : null}
            {itinerary.startDate && itinerary.endDate ? (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays aria-hidden="true" className="size-4 text-moss-700" />
                {formatShortDate(itinerary.startDate)} a {formatShortDate(itinerary.endDate)}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Clock3 aria-hidden="true" className="size-4 text-moss-700" />
              {pluralize(days.length, "dia", "dias")} · {pluralize(stops, "parada", "paradas")}
            </span>
          </p>
        </div>
        <PaperWave tone="cream" className="absolute inset-x-0 -bottom-px" />
      </header>
      <div className="mx-auto max-w-4xl px-5 pb-16 pt-4 sm:px-8">
        {itinerary.notes ? (
          <div className="paper-light mb-10 rounded-card border border-cream-500/80 p-6 shadow-[var(--shadow-paper)]">
            <p className="mb-2 text-[0.85rem] font-semibold uppercase tracking-[0.12em] text-terracotta-700">Antes de partir</p>
            <Paragraphs text={itinerary.notes} className="font-serif italic text-forest-800" />
          </div>
        ) : null}
        {days.length === 0 ? (
          <p className="text-ink-muted">Este diário ainda não tem dias planejados.</p>
        ) : (
          <ol aria-label="Dias da viagem">
            {days.map((day, index) => (
              <DayEntry key={day.id} day={day} last={index === days.length - 1} />
            ))}
          </ol>
        )}
        <div className="mt-6 flex flex-col items-start gap-4 rounded-card border border-dashed border-cream-600 bg-cream-100/70 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-[1.3rem] font-bold text-forest-900">Gostou do caminho?</h2>
            <p className="text-ink-soft">Veja o que tem vaga {itinerary.destination ? `em ${itinerary.destination.name}` : "pelo Paraná"} e monte o seu.</p>
          </div>
          <Link href={itinerary.destination ? `/explorar?destino=${itinerary.destination.slug}` : "/explorar"} className={buttonVariants({ variant: "primary" })}>
            Explorar
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  );
}

export function JournalView({ slug, initialData }: { slug: string; initialData: PublicItinerary | null }) {
  const query = usePublicItineraryQuery(slug, initialData);
  if (query.isPending) return <GralhaLoader className="py-32" label="Abrindo o diário…" />;
  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <div className="px-5 py-16">
          <NotFoundState
            title="Roteiro não encontrado"
            description="O autor pode ter deixado o roteiro privado."
            action={
              <Link href="/roteiros" className={buttonVariants({ variant: "primary" })}>
                Ver outros roteiros
              </Link>
            }
          />
        </div>
      );
    }
    return <QueryError className="px-5 py-16" error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }
  return <JournalBody itinerary={query.data} />;
}
