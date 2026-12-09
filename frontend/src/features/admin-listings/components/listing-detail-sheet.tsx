"use client";

import type { AdminListing, PartnerAccommodation, PartnerExperience } from "@viajar/contracts";
import { CircleAlert, Clock, MapPin, Users } from "lucide-react";
import type { ReactNode } from "react";
import { ListingStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCents, formatDateTime, pluralize } from "@/lib/format";
import type { ModerationAction } from "../api";
import { useAdminListingQuery } from "../hooks";
import { cancellationPolicyLabels, formatDuration, listingTypeLabels } from "./listing-labels";

interface ListingDetailSheetProps {
  listing: AdminListing | null;
  onOpenChange: (open: boolean) => void;
  onAction: (action: ModerationAction) => void;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[0.85rem] font-semibold text-ink-muted">{label}</dt>
      <dd className="text-[0.98rem] text-forest-900">{children}</dd>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="font-serif text-[1.15rem] font-bold text-forest-900">{children}</h3>;
}

function Photos({ photos }: { photos: PartnerAccommodation["photos"] }) {
  if (photos.length === 0) {
    return <p className="rounded-field border border-dashed border-cream-500 px-4 py-3 text-[0.95rem] text-ink-muted">O parceiro ainda não enviou fotos.</p>;
  }
  const [cover, ...rest] = photos;
  return (
    <div className="flex flex-col gap-2">
      {cover ? <img src={cover.url} alt={cover.alt} className="aspect-[16/9] w-full rounded-card border border-cream-500/70 object-cover" /> : null}
      {rest.length > 0 ? (
        <ul className="grid grid-cols-4 gap-2">
          {rest.map((photo) => (
            <li key={photo.id}>
              <img src={photo.url} alt={photo.alt} className="aspect-square w-full rounded-field border border-cream-500/70 object-cover" />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AccommodationBody({ data }: { data: PartnerAccommodation }) {
  return (
    <>
      <dl className="grid grid-cols-2 gap-4">
        <Fact label="Categoria">{data.category.name}</Fact>
        <Fact label="Região">{data.region.name}</Fact>
        <Fact label="Endereço">{data.address}</Fact>
        <Fact label="Entrada e saída">
          {data.checkInTime} · {data.checkOutTime}
        </Fact>
        <Fact label="Cancelamento">{cancellationPolicyLabels[data.cancellationPolicy]}</Fact>
        <Fact label="Diária a partir de">{data.minPriceCents !== null ? formatCents(data.minPriceCents) : "Sem acomodações"}</Fact>
      </dl>
      <section className="flex flex-col gap-2">
        <SectionTitle>Descrição</SectionTitle>
        <p className="whitespace-pre-line text-[0.98rem] leading-relaxed text-ink-soft">{data.description}</p>
        {data.houseRules ? <p className="whitespace-pre-line text-[0.95rem] text-ink-muted">Regras da casa: {data.houseRules}</p> : null}
      </section>
      <section className="flex flex-col gap-2">
        <SectionTitle>Acomodações</SectionTitle>
        {data.units.length === 0 ? (
          <p className="rounded-field border border-dashed border-cream-500 px-4 py-3 text-[0.95rem] text-ink-muted">Nenhuma acomodação cadastrada.</p>
        ) : (
          <div className="overflow-x-auto rounded-field border border-cream-500/80 scrollbar-thin">
            <table className="w-full min-w-[28rem] text-[0.95rem]">
              <thead>
                <tr className="bg-cream-200/70 text-left text-ink-soft">
                  <th scope="col" className="px-3 py-2 font-semibold">Nome</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Hóspedes</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Diária</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Unidades</th>
                </tr>
              </thead>
              <tbody>
                {data.units.map((unit) => (
                  <tr key={unit.id} className="border-t border-cream-300">
                    <td className="px-3 py-2">
                      <span className="font-medium text-forest-900">{unit.name}</span>
                      {unit.active ? null : <span className="ml-2 text-[0.85rem] text-ink-muted">(inativa)</span>}
                      {unit.bedSetup ? <span className="block text-[0.85rem] text-ink-muted">{unit.bedSetup}</span> : null}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{unit.capacity}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCents(unit.basePriceCents)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{unit.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {data.amenities.length > 0 ? (
        <section className="flex flex-col gap-2">
          <SectionTitle>Comodidades</SectionTitle>
          <ul className="flex flex-wrap gap-1.5">
            {data.amenities.map((amenity) => (
              <li key={amenity.id} className="rounded-pill border border-cream-500 bg-cream-100 px-3 py-1 text-[0.9rem] text-ink-soft">
                {amenity.name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function ExperienceBody({ data }: { data: PartnerExperience }) {
  return (
    <>
      <dl className="grid grid-cols-2 gap-4">
        <Fact label="Categoria">{data.category.name}</Fact>
        <Fact label="Região">{data.region.name}</Fact>
        <Fact label="Duração">
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden="true" className="size-4 text-moss-700" />
            {formatDuration(data.durationMinutes)}
          </span>
        </Fact>
        <Fact label="Preço por pessoa">{formatCents(data.pricePerPersonCents)}</Fact>
        <Fact label="Capacidade por sessão">
          <span className="inline-flex items-center gap-1.5">
            <Users aria-hidden="true" className="size-4 text-moss-700" />
            {pluralize(data.maxCapacity, "pessoa", "pessoas")}
          </span>
        </Fact>
        <Fact label="Idade mínima">{data.minAge > 0 ? `${data.minAge} anos` : "Livre"}</Fact>
        <Fact label="Cancelamento">{cancellationPolicyLabels[data.cancellationPolicy]}</Fact>
      </dl>
      <section className="flex flex-col gap-2">
        <SectionTitle>Descrição</SectionTitle>
        <p className="whitespace-pre-line text-[0.98rem] leading-relaxed text-ink-soft">{data.description}</p>
      </section>
      <section className="flex flex-col gap-2">
        <SectionTitle>Ponto de encontro</SectionTitle>
        <p className="flex items-start gap-1.5 text-[0.98rem] text-ink-soft">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-moss-700" />
          {data.meetingPoint}
        </p>
      </section>
      {data.included ? (
        <section className="flex flex-col gap-2">
          <SectionTitle>O que está incluso</SectionTitle>
          <p className="whitespace-pre-line text-[0.98rem] text-ink-soft">{data.included}</p>
        </section>
      ) : null}
      <p className="rounded-field border border-cream-500/80 bg-cream-100 px-4 py-3 text-[0.92rem] text-ink-muted">
        As sessões e vagas desta experiência são gerenciadas pelo parceiro e não aparecem nesta revisão.
      </p>
    </>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <Skeleton className="aspect-[16/9] w-full rounded-card" />
      <div className="grid grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function Actions({ status, onAction }: { status: AdminListing["status"]; onAction: (action: ModerationAction) => void }) {
  if (status === "pending_review") {
    return (
      <>
        <Button variant="ghost" onClick={() => onAction("reject")} className="text-danger-700 hover:bg-danger-100">
          Recusar
        </Button>
        <Button variant="secondary" onClick={() => onAction("approve")}>
          Aprovar anúncio
        </Button>
      </>
    );
  }
  if (status === "published") {
    return (
      <Button variant="destructive" onClick={() => onAction("suspend")}>
        Suspender anúncio
      </Button>
    );
  }
  if (status === "suspended") {
    return (
      <Button variant="secondary" onClick={() => onAction("reinstate")}>
        Reativar anúncio
      </Button>
    );
  }
  return <p className="text-[0.92rem] text-ink-muted">{status === "draft" ? "Rascunho ainda não enviado para análise." : "Aguardando o parceiro corrigir e reenviar."}</p>;
}

export function ListingDetailSheet({ listing, onOpenChange, onAction }: ListingDetailSheetProps) {
  const query = useAdminListingQuery(listing?.type, listing?.id);
  const detail = query.data;
  const status = detail?.data.status ?? listing?.status;
  const rejectionReason = detail?.data.rejectionReason ?? listing?.rejectionReason;

  return (
    <Sheet open={Boolean(listing)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[min(40rem,100vw)]">
        {listing ? (
          <div className="flex h-full flex-col">
            <div className="flex flex-col gap-2 border-b border-cream-500/70 px-6 pb-4 pt-6 pr-16">
              <div className="flex flex-wrap items-center gap-2">
                {status ? <ListingStatusBadge status={status} /> : null}
                <span className="text-[0.92rem] text-ink-muted">{listingTypeLabels[listing.type]}</span>
              </div>
              <SheetTitle className="font-serif text-[1.6rem] font-bold leading-tight text-forest-900">{listing.name}</SheetTitle>
              <SheetDescription className="text-[0.95rem] text-ink-soft">
                {listing.partner.tradeName} · {listing.destination.name}
              </SheetDescription>
            </div>
            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5 scrollbar-thin">
              {rejectionReason && (status === "rejected" || status === "suspended") ? (
                <div role="note" className="flex items-start gap-2.5 rounded-field border border-danger-600/40 bg-danger-100 px-4 py-3 text-[0.95rem] text-danger-700">
                  <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <p>
                    <span className="font-semibold">{status === "rejected" ? "Motivo da recusa: " : "Motivo da suspensão: "}</span>
                    {rejectionReason}
                  </p>
                </div>
              ) : null}
              {query.isError && !detail ? (
                <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} compact />
              ) : !detail ? (
                <DetailSkeleton />
              ) : (
                <>
                  <Photos photos={detail.data.photos} />
                  <p className="text-[1rem] text-ink-soft">{detail.data.summary}</p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.92rem] text-ink-muted">
                    {detail.data.ratingCount > 0 ? <RatingStars value={detail.data.ratingAvg} count={detail.data.ratingCount} /> : <span>Sem avaliações</span>}
                    <span>{pluralize(detail.data.bookingCount, "reserva", "reservas")}</span>
                    <span>Atualizado em {formatDateTime(detail.data.updatedAt)}</span>
                  </div>
                  {detail.type === "accommodation" ? <AccommodationBody data={detail.data} /> : <ExperienceBody data={detail.data} />}
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-cream-500/70 bg-cream-100/80 px-6 py-4">
              {status ? <Actions status={status} onAction={onAction} /> : null}
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
