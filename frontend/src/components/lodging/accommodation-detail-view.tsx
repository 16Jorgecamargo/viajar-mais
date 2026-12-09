"use client";

import type { AccommodationDetail } from "@viajar/contracts";
import { CalendarClock, Check, Clock4, DoorOpen, Handshake, MapPin, ScrollText } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { AccommodationBookingPanel } from "@/components/booking/booking-panels";
import { Breadcrumbs, CancellationPolicyCard, DetailSection, FactList, Paragraphs } from "@/components/catalog/detail-blocks";
import { PhotoGallery } from "@/components/catalog/photo-gallery";
import { ReviewsSection } from "@/components/catalog/reviews-section";
import { useUrlPatch } from "@/components/catalog/use-url-patch";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { buttonVariants } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-field";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { errorMessage, isApiError } from "@/lib/api-error";
import { pluralize } from "@/lib/format";
import { useAccommodationQuery } from "@/features/lodging/hooks";
import type { StayParams } from "@/features/lodging/keys";
import { readStayParams } from "@/features/lodging/stay";
import { AvailabilityCalendar } from "./availability-calendar";
import { StayControls, UnitsList } from "./units-list";

const fallbackPhoto = "/assets/images/journey/card-chalet-forest.webp";
interface BodyProps {
  accommodation: AccommodationDetail;
  stay: StayParams;
  onStayChange: (stay: StayParams) => void;
  refreshing: boolean;
  stayError: string | null;
}

function AccommodationBody({ accommodation, stay, onStayChange, refreshing, stayError }: BodyProps) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-6 sm:px-8">
      <Breadcrumbs
        className="mb-4"
        items={[
          { href: "/hospedagens", label: "Hospedagens" },
          { href: `/destinos/${accommodation.destination.slug}`, label: accommodation.destination.name },
          { label: accommodation.name },
        ]}
      />
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <span className="self-start rounded-xs bg-forest-900/90 px-2.5 py-1 text-[0.8rem] font-semibold uppercase tracking-wide text-cream-100">{accommodation.category.name}</span>
          <h1 className="font-display text-[clamp(2rem,4.2vw,3.2rem)] leading-[1.04] text-forest-900">{accommodation.name}</h1>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-soft">
            {accommodation.rating.count > 0 ? <RatingStars value={accommodation.rating.average} count={accommodation.rating.count} /> : <span className="text-ink-muted">Ainda sem avaliações</span>}
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-4 text-terracotta-700" />
              <span>
                <Link href={`/destinos/${accommodation.destination.slug}`} className="underline-offset-4 hover:underline">
                  {accommodation.destination.name}
                </Link>
                {`, ${accommodation.region.name}`}
              </span>
            </span>
            {accommodation.bookingCount > 0 ? <span className="text-ink-muted">{pluralize(accommodation.bookingCount, "reserva feita", "reservas feitas")}</span> : null}
          </p>
        </div>
        <FavoriteButton target="accommodation" id={accommodation.id} name={accommodation.name} variant="inline" className="self-start md:self-auto" />
      </div>

      <PhotoGallery photos={accommodation.photos} title={accommodation.name} fallback={fallbackPhoto} />

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-14">
            <DetailSection id="sobre" title="Sobre a hospedagem">
              <p className="font-serif text-[1.25rem] italic leading-snug text-forest-800">{accommodation.summary}</p>
              <Paragraphs text={accommodation.description} />
              <p className="inline-flex items-center gap-2 text-[0.98rem] text-ink-muted">
                <Handshake aria-hidden="true" className="size-4 text-moss-700" />
                Anfitrião: <strong className="font-semibold text-forest-900">{accommodation.partner.tradeName}</strong>
              </p>
            </DetailSection>

          {accommodation.amenities.length > 0 ? (
                <DetailSection id="comodidades" title="Comodidades">
                <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {accommodation.amenities.map((amenity) => (
                    <li key={amenity.id} className="flex items-center gap-2.5 text-[1.02rem] text-ink-soft">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-moss-100 text-moss-800">
                        <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
                      </span>
                      {amenity.name}
                    </li>
                  ))}
                </ul>
              </DetailSection>
            ) : null}

          <DetailSection id="acomodacoes" title="Acomodações">
            <StayControls stay={stay} onChange={onStayChange} pending={refreshing} />
            <FormAlert message={stayError} />
            <div className={refreshing ? "opacity-60 transition-opacity" : "transition-opacity"}>
              <UnitsList units={accommodation.units} stay={stay} />
            </div>
          </DetailSection>

          <DetailSection id="disponibilidade" title="Calendário de disponibilidade">
            <AvailabilityCalendar slug={accommodation.slug} units={accommodation.units} />
          </DetailSection>

          <DetailSection id="regras" title="Regras e horários">
            <FactList
              items={[
                { icon: <Clock4 />, label: "Check-in", value: `A partir das ${accommodation.checkInTime}` },
                { icon: <DoorOpen />, label: "Check-out", value: `Até as ${accommodation.checkOutTime}` },
                { icon: <MapPin />, label: "Endereço", value: accommodation.address },
                { icon: <CalendarClock />, label: "Estadia máxima", value: "Até 30 noites por reserva" },
              ]}
            />
            {accommodation.houseRules ? (
              <div className="flex gap-3 rounded-card border border-cream-500/80 bg-cream-50/70 p-5">
                <ScrollText aria-hidden="true" className="mt-1 size-5 shrink-0 text-terracotta-700" />
                <div>
                  <h3 className="font-semibold text-forest-900">Regras da casa</h3>
                  <Paragraphs text={accommodation.houseRules} className="mt-1 text-base" />
                </div>
              </div>
            ) : null}
            <CancellationPolicyCard policy={accommodation.cancellationPolicy} />
          </DetailSection>

          <ReviewsSection target="accommodation" listingId={accommodation.id} rating={accommodation.rating} />
        </div>
        <div id="reservar" className="scroll-mt-28">
          <AccommodationBookingPanel accommodation={accommodation} />
        </div>
      </div>
    </div>
  );
}

export function AccommodationDetailView({ slug, initialData, initialStay }: { slug: string; initialData: AccommodationDetail | null; initialStay: StayParams }) {
  const searchParams = useSearchParams();
  const patch = useUrlPatch();
  const stay = useMemo(() => readStayParams(searchParams), [searchParams]);
  const sameAsInitial = stay.checkIn === initialStay.checkIn && stay.checkOut === initialStay.checkOut && stay.guests === initialStay.guests;
  const query = useAccommodationQuery(slug, stay, sameAsInitial ? initialData : null);

  if (query.isPending) return <GralhaLoader className="py-32" label="Abrindo a hospedagem…" />;
  const detail = query.data;
  if (!detail) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <div className="px-5 py-16">
          <NotFoundState
            title="Hospedagem não encontrada"
            description="Ela pode ter saído do ar ou o endereço mudou."
            action={
              <Link href="/hospedagens" className={buttonVariants({ variant: "primary" })}>
                Ver hospedagens
              </Link>
            }
          />
        </div>
      );
    }
    return <QueryError className="px-5 py-16" error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }
  return (
    <AccommodationBody
      accommodation={detail}
      stayError={query.isError ? errorMessage(query.error) : null}
      stay={stay}
      refreshing={query.isFetching}
      onStayChange={(next) => patch({ checkIn: next.checkIn, checkOut: next.checkOut, guests: next.guests })}
    />
  );
}
