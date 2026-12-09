"use client";

import type { DestinationDetail } from "@viajar/contracts";
import { ArrowRight, CalendarHeart, Compass, Lightbulb, MapPin } from "lucide-react";
import Link from "next/link";
import { artAssets } from "@/components/art/assets";
import { PaperWave } from "@/components/art/paper-wave";
import { Breadcrumbs, DetailSection, Paragraphs } from "@/components/catalog/detail-blocks";
import { AccommodationResultCard, ExperienceResultCard } from "@/components/catalog/listing-cards";
import { PhotoGallery } from "@/components/catalog/photo-gallery";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { pluralize } from "@/lib/format";
import { useDestinationQuery } from "@/features/geo/hooks";

const fallbackCover = "/assets/images/journey/card-chalet-forest.webp";

function Hero({ destination }: { destination: DestinationDetail }) {
  return (
    <header className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-[#f9d7ac] via-orange-100 to-cream-200" aria-hidden="true" />
      <img src={artAssets.duskRange} alt="" aria-hidden="true" className="pointer-events-none absolute bottom-6 left-1/2 -z-10 w-full min-w-[56rem] max-w-none -translate-x-1/2 opacity-80" />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-[clamp(6rem,10vw,9rem)] pt-8 sm:px-8 md:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="flex flex-col gap-4">
          <Breadcrumbs items={[{ href: "/destinos", label: "Destinos" }, { href: `/destinos?regiao=${destination.region.code}`, label: destination.region.name }, { label: destination.name }]} />
          <p className="inline-flex items-center gap-2 text-[0.95rem] font-semibold text-terracotta-800">
            <MapPin aria-hidden="true" className="size-4" />
            {destination.municipality} · {destination.state}
            {destination.category ? <span className="rounded-xs bg-forest-900/85 px-2 py-0.5 text-[0.8rem] uppercase tracking-wide text-cream-100">{destination.category.name}</span> : null}
          </p>
          <h1 className="font-display text-[clamp(2.4rem,5vw,4rem)] leading-[1.02] text-forest-900">{destination.name}</h1>
          {destination.summary ? <p className="max-w-[52ch] text-[1.12rem] leading-relaxed text-ink-soft">{destination.summary}</p> : null}
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href={`/explorar?destino=${destination.slug}`} className={buttonVariants({ variant: "primary", size: "lg" })}>
              Explorar {destination.name}
              <ArrowRight aria-hidden="true" />
            </Link>
            <a href="#pontos" className={buttonVariants({ variant: "paper", size: "lg" })}>
              O que ver
            </a>
          </div>
          <p className="text-[0.95rem] text-ink-muted">
            {pluralize(destination.accommodationCount, "hospedagem", "hospedagens")} e {pluralize(destination.experienceCount, "experiência", "experiências")} publicadas
          </p>
        </div>
        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="relative rotate-[1.5deg] rounded-sheet border-[10px] border-cream-50 bg-cream-50 shadow-[var(--shadow-float)]">
            <img src={destination.coverImage ?? fallbackCover} alt={`Ilustração de ${destination.name}`} className="aspect-[4/3] w-full rounded-card object-cover" />
          </div>
          <img src={artAssets.postmark} alt="" aria-hidden="true" className="pointer-events-none absolute -left-6 -top-6 w-40 rotate-[-10deg] opacity-80 mix-blend-multiply" />
        </div>
      </div>
      <PaperWave tone="cream" className="absolute inset-x-0 -bottom-px" />
    </header>
  );
}

function DestinationBody({ destination }: { destination: DestinationDetail }) {
  const hasTips = Boolean(destination.bestSeason || destination.travelTips);
  return (
    <>
      <Hero destination={destination} />
      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 pt-6 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Reveal>
            <DetailSection id="sobre" title={`Sobre ${destination.name}`}>
              {destination.description ? <Paragraphs text={destination.description} /> : <p className="text-ink-muted">A descrição completa deste destino ainda está sendo escrita.</p>}
            </DetailSection>
          </Reveal>
          {hasTips ? (
            <Reveal className="flex flex-col gap-4">
              {destination.bestSeason ? (
                <div className="relief-moss relative overflow-hidden rounded-card p-5 text-white shadow-[var(--shadow-paper)]">
                  <p className="flex items-center gap-2 text-[0.85rem] font-semibold uppercase tracking-[0.12em] text-moss-100">
                    <CalendarHeart aria-hidden="true" className="size-4" />
                    Melhor época
                  </p>
                  <p className="mt-1 font-serif text-[1.35rem] font-bold leading-snug">{destination.bestSeason}</p>
                  <img src={artAssets.leaves} alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-6 w-28 opacity-60" />
                </div>
              ) : null}
              {destination.travelTips ? (
                <div className="paper-light rounded-card border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
                  <p className="flex items-center gap-2 text-[0.85rem] font-semibold uppercase tracking-[0.12em] text-terracotta-700">
                    <Lightbulb aria-hidden="true" className="size-4" />
                    Dicas de viagem
                  </p>
                  <Paragraphs text={destination.travelTips} className="mt-2 text-base" />
                </div>
              ) : null}
            </Reveal>
          ) : null}
        </div>

        <DetailSection id="pontos" title="Pontos de interesse">
          {destination.pointsOfInterest.length === 0 ? (
            <EmptyState compact art="compass" title="Ainda sem pontos de interesse" description="Os lugares imperdíveis deste destino aparecem aqui assim que forem cadastrados." />
          ) : (
            <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {destination.pointsOfInterest.map((point, index) => (
                <RevealItem as="li" key={point.id}>
                  <article className="paper-light relative flex h-full gap-4 rounded-card border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
                    <span className="font-display text-[2.2rem] leading-none text-orange-500/80" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="flex flex-col gap-1.5">
                      <span className="self-start rounded-xs bg-petrol-100 px-2 py-0.5 text-[0.8rem] font-semibold uppercase tracking-wide text-petrol-800">{point.kind}</span>
                      <h3 className="font-serif text-[1.2rem] font-bold leading-snug text-forest-900">{point.name}</h3>
                      {point.description ? <p className="text-[0.98rem] text-ink-soft">{point.description}</p> : null}
                    </div>
                  </article>
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </DetailSection>

        {destination.photos.length > 1 ? (
          <DetailSection id="galeria" title="Galeria">
            <PhotoGallery photos={destination.photos} title={destination.name} fallback={destination.coverImage ?? fallbackCover} />
          </DetailSection>
        ) : null}

        <DetailSection
          id="hospedagens"
          title={`Onde ficar em ${destination.name}`}
          aside={
            destination.accommodationCount > 0 ? (
              <Link href={`/hospedagens?destino=${destination.slug}`} className={buttonVariants({ variant: "link" })}>
                Ver todas as hospedagens
                <ArrowRight aria-hidden="true" />
              </Link>
            ) : null
          }
        >
          {destination.topAccommodations.length === 0 ? (
            <EmptyState
              compact
              art="araucaria"
              title="Nenhuma hospedagem publicada aqui ainda"
              description="Que tal procurar na mesma região?"
              action={
                <Link href={`/hospedagens?regiao=${destination.region.code}`} className={buttonVariants({ variant: "paper" })}>
                  Hospedagens em {destination.region.name}
                </Link>
              }
            />
          ) : (
            <RevealGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destination.topAccommodations.map((item) => (
                <RevealItem key={item.id}>
                  <AccommodationResultCard item={item} />
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </DetailSection>

        <DetailSection
          id="experiencias"
          title="O que fazer"
          aside={
            destination.experienceCount > 0 ? (
              <Link href={`/experiencias?destino=${destination.slug}`} className={buttonVariants({ variant: "link" })}>
                Ver todas as experiências
                <ArrowRight aria-hidden="true" />
              </Link>
            ) : null
          }
        >
          {destination.topExperiences.length === 0 ? (
            <EmptyState
              compact
              art="compass"
              title="Nenhuma experiência publicada aqui ainda"
              description="Veja o que há para fazer nas cidades vizinhas."
              action={
                <Link href={`/experiencias?regiao=${destination.region.code}`} className={buttonVariants({ variant: "paper" })}>
                  Experiências em {destination.region.name}
                </Link>
              }
            />
          ) : (
            <RevealGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destination.topExperiences.map((item) => (
                <RevealItem key={item.id}>
                  <ExperienceResultCard item={item} />
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </DetailSection>
      </div>
      <section aria-label={`Explorar ${destination.name}`} className="mx-auto max-w-7xl px-5 pb-16 pt-14 sm:px-8">
        <div data-surface="dark" className="relief-forest relative overflow-hidden rounded-sheet shadow-[var(--shadow-float)]">
          <img src={artAssets.duskRange} alt="" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-20 mix-blend-luminosity" />
          <div className="relative flex flex-col items-start gap-5 px-6 py-10 sm:px-10 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              <img src={artAssets.compass} alt="" aria-hidden="true" className="hidden w-20 drop-shadow-[0_6px_8px_rgb(0_0_0/0.35)] sm:block" />
              <div>
                <h2 className="font-display text-[clamp(1.6rem,3vw,2.3rem)] leading-tight text-cream-200">Pronto para ir a {destination.name}?</h2>
                <p className="mt-1 text-ink-on-dark-muted">Escolha as datas e veja tudo o que tem vaga por lá.</p>
              </div>
            </div>
            <Link href={`/explorar?destino=${destination.slug}`} className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
              <Compass aria-hidden="true" />
              Explorar com filtros
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function DestinationDetailView({ slug, initialData }: { slug: string; initialData: DestinationDetail | null }) {
  const query = useDestinationQuery(slug, initialData);
  if (query.isPending) return <GralhaLoader className="py-32" label="Abrindo o destino…" />;
  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <div className="px-5 py-16">
          <NotFoundState
            title="Destino não encontrado"
            description="Ele pode ter saído do ar ou o endereço mudou."
            action={
              <Link href="/destinos" className={buttonVariants({ variant: "primary" })}>
                Ver destinos
              </Link>
            }
          />
        </div>
      );
    }
    return <QueryError className="px-5 py-16" error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }
  return <DestinationBody destination={query.data} />;
}
