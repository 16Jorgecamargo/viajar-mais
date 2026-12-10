"use client";

import { ArrowRight, BedDouble, StickyNote, Tent, Ticket } from "lucide-react";
import Link from "next/link";
import { ReservationStatusBadge } from "@/components/ui/badge";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { useItinerarySummaryQuery } from "@/features/itineraries/hooks";
import { formatCents, formatDate } from "@/lib/format";

export function ItinerarySummaryPanel({ itineraryId }: { itineraryId: string }) {
  const query = useItinerarySummaryQuery(itineraryId);
  return (
    <section aria-labelledby="itinerary-summary-title" className="paper-light @container flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-6">
      <h2 id="itinerary-summary-title" className="font-serif text-[1.35rem] font-bold text-forest-900">
        Resumo da viagem
      </h2>
      {query.isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Carregando resumo">
          <Skeleton className="h-16 w-full rounded-field" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      ) : query.isError ? (
        <QueryError compact error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-2 @[24rem]:grid-cols-3 @[24rem]:text-center">
            {[
              { label: "Hospedagens", value: query.data.counts.accommodations, Icon: BedDouble },
              { label: "Experiências", value: query.data.counts.experiences, Icon: Tent },
              { label: "Anotações", value: query.data.counts.notes, Icon: StickyNote },
            ].map(({ label, value, Icon }) => (
              <div
                key={label}
                className="flex min-w-0 items-center gap-3 rounded-field border border-cream-500 bg-cream-50 px-3 py-2 @[24rem]:flex-col @[24rem]:gap-1 @[24rem]:px-2 @[24rem]:py-3"
              >
                <Icon aria-hidden="true" className="order-1 size-4 shrink-0 text-terracotta-700" />
                <dt className="order-2 min-w-0 flex-1 text-[0.95rem] text-ink-soft @[24rem]:order-3 @[24rem]:flex-none @[24rem]:text-[0.8rem] @[24rem]:text-ink-muted">
                  {label}
                </dt>
                <dd className="order-3 font-serif text-xl font-bold leading-none tabular-nums text-forest-900 @[24rem]:order-2 @[24rem]:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
          <dl className="flex flex-col gap-2 text-[0.98rem]">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-ink-soft">Já reservado</dt>
              <dd className="font-semibold tabular-nums text-moss-700">{formatCents(query.data.bookedTotalCents)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-ink-soft">
                Estimativa do que falta reservar
                {query.data.counts.unbookedServices > 0 ? <span className="text-ink-muted"> ({query.data.counts.unbookedServices})</span> : null}
              </dt>
              <dd className="font-semibold tabular-nums text-ink">{formatCents(query.data.estimatedUnbookedCents)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-cream-500 pt-2">
              <dt className="font-serif text-lg font-bold text-forest-900">Total estimado</dt>
              <dd className="font-serif text-[1.4rem] font-bold tabular-nums text-forest-900">{formatCents(query.data.estimatedTotalCents)}</dd>
            </div>
          </dl>
          <p className="text-[0.85rem] text-ink-muted">A estimativa usa o menor preço de cada serviço ainda sem reserva. O valor final aparece ao reservar.</p>
          <div className="flex flex-col gap-2 border-t border-dashed border-cream-500 pt-3">
            <h3 className="flex items-center gap-2 font-semibold text-forest-900">
              <Ticket aria-hidden="true" className="size-4 text-terracotta-700" />
              Reservas vinculadas
            </h3>
            {query.data.reservations.length === 0 ? (
              <p className="text-[0.92rem] text-ink-muted">Nenhuma ainda. Use “Editar horário e reserva” em uma atividade ou traga uma reserva pela aba Reservas.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {query.data.reservations.map((reservation) => (
                  <li key={reservation.id}>
                    <Link
                      href={`/conta/reservas/${reservation.code}`}
                      className="group flex items-center justify-between gap-3 rounded-field border border-cream-500 bg-cream-50 px-3 py-2 transition-colors hover:border-cream-600"
                    >
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="break-words font-semibold text-forest-900">{reservation.listingName}</span>
                        <span className="text-[0.85rem] text-ink-muted">
                          {reservation.code}
                          {reservation.checkIn ? ` · ${formatDate(reservation.checkIn, "d MMM")}` : ""} · {formatCents(reservation.totalCents)}
                        </span>
                        <ReservationStatusBadge status={reservation.status} className="self-start" />
                      </span>
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
