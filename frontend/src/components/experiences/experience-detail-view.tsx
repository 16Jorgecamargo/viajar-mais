"use client";

import type { ExperienceDetail } from "@viajar/contracts";
import { Baby, Clock3, Handshake, MapPin, PackageCheck, Users } from "lucide-react";
import Link from "next/link";
import { ExperienceBookingPanel } from "@/components/booking/booking-panels";
import { Breadcrumbs, CancellationPolicyCard, DetailSection, FactList, Paragraphs } from "@/components/catalog/detail-blocks";
import { formatDuration } from "@/components/catalog/listing-format";
import { PhotoGallery } from "@/components/catalog/photo-gallery";
import { ReviewsSection } from "@/components/catalog/reviews-section";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { buttonVariants } from "@/components/ui/button";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { isApiError } from "@/lib/api-error";
import { formatCents, pluralize } from "@/lib/format";
import { useExperienceQuery } from "@/features/experiences/hooks";
import { SessionsCalendar } from "./sessions-calendar";

const fallbackPhoto = "/assets/images/journey/experience-trail.webp";

function ExperienceBody({ experience }: { experience: ExperienceDetail }) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-6 sm:px-8">
      <Breadcrumbs
        className="mb-4"
        items={[
          { href: "/experiencias", label: "Experiências" },
          { href: `/destinos/${experience.destination.slug}`, label: experience.destination.name },
          { label: experience.name },
        ]}
      />
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <span className="self-start rounded-xs bg-forest-900/90 px-2.5 py-1 text-[0.8rem] font-semibold uppercase tracking-wide text-cream-100">{experience.category.name}</span>
          <h1 className="font-display text-[clamp(2rem,4.2vw,3.2rem)] leading-[1.04] text-forest-900">{experience.name}</h1>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-soft">
            {experience.rating.count > 0 ? <RatingStars value={experience.rating.average} count={experience.rating.count} /> : <span className="text-ink-muted">Ainda sem avaliações</span>}
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-4 text-terracotta-700" />
              <span>
                <Link href={`/destinos/${experience.destination.slug}`} className="underline-offset-4 hover:underline">
                  {experience.destination.name}
                </Link>
                {`, ${experience.region.name}`}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 aria-hidden="true" className="size-4 text-moss-700" />
              {formatDuration(experience.durationMinutes)}
            </span>
          </p>
        </div>
        <FavoriteButton target="experience" id={experience.id} name={experience.name} variant="inline" className="self-start md:self-auto" />
      </div>

      <PhotoGallery photos={experience.photos} title={experience.name} fallback={fallbackPhoto} />

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-14">
          <DetailSection id="sobre" title="Como é a experiência">
            <p className="font-serif text-[1.25rem] italic leading-snug text-forest-800">{experience.summary}</p>
            <Paragraphs text={experience.description} />
            <FactList
              items={[
                { icon: <Clock3 />, label: "Duração", value: formatDuration(experience.durationMinutes) },
                { icon: <Users />, label: "Grupo", value: `Até ${pluralize(experience.maxCapacity, "participante", "participantes")}` },
                { icon: <Baby />, label: "Idade mínima", value: experience.minAge > 0 ? `${experience.minAge} anos` : "Livre para todas as idades" },
                { icon: <MapPin />, label: "Ponto de encontro", value: experience.meetingPoint },
              ]}
            />
            {experience.included ? (
              <div className="flex gap-3 rounded-card border border-cream-500/80 bg-cream-50/70 p-5">
                <PackageCheck aria-hidden="true" className="mt-1 size-5 shrink-0 text-moss-700" />
                <div>
                  <h3 className="font-semibold text-forest-900">O que está incluído</h3>
                  <Paragraphs text={experience.included} className="mt-1 text-base" />
                </div>
              </div>
            ) : null}
            <p className="inline-flex items-center gap-2 text-[0.98rem] text-ink-muted">
              <Handshake aria-hidden="true" className="size-4 text-moss-700" />
              Organizado por <strong className="font-semibold text-forest-900">{experience.partner.tradeName}</strong>
            </p>
          </DetailSection>

          <DetailSection
            id="datas"
            title="Datas e vagas"
            aside={<span className="text-[0.95rem] text-ink-muted">A partir de {formatCents(experience.pricePerPersonCents)} por pessoa</span>}
          >
            <SessionsCalendar sessions={experience.sessions} />
          </DetailSection>

          <DetailSection id="cancelamento" title="Se os planos mudarem">
            <CancellationPolicyCard policy={experience.cancellationPolicy} />
          </DetailSection>

          <ReviewsSection target="experience" listingId={experience.id} rating={experience.rating} />
        </div>
        <div id="reservar" className="scroll-mt-28">
          <ExperienceBookingPanel experience={experience} />
        </div>
      </div>
    </div>
  );
}

export function ExperienceDetailView({ slug, initialData }: { slug: string; initialData: ExperienceDetail | null }) {
  const query = useExperienceQuery(slug, initialData);
  if (query.isPending) return <GralhaLoader className="py-32" label="Abrindo a experiência…" />;
  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <div className="px-5 py-16">
          <NotFoundState
            title="Experiência não encontrada"
            description="Ela pode ter saído do ar ou o endereço mudou."
            action={
              <Link href="/experiencias" className={buttonVariants({ variant: "primary" })}>
                Ver experiências
              </Link>
            }
          />
        </div>
      );
    }
    return <QueryError className="px-5 py-16" error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }
  return <ExperienceBody experience={query.data} />;
}
