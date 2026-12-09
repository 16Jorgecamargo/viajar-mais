"use client";

import type { ReservationSummary } from "@viajar/contracts";
import { ArrowRight, CalendarDays, CreditCard, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { OverviewSection } from "@/features/account/components/overview-layout";
import { useReservationsQuery } from "@/features/reservations/hooks";
import { peopleLabel, scheduleLabel } from "@/features/reservations/schedule";
import { formatRelative } from "@/lib/format";

function startOf(reservation: ReservationSummary): number {
  return Date.parse(reservation.startsAt ?? reservation.checkIn ?? reservation.createdAt);
}

function NextTripContent() {
  const [openedAt] = useState(() => Date.now());
  const confirmed = useReservationsQuery({ status: "confirmed", page: 1, pageSize: 50 });
  const pending = useReservationsQuery({ status: "pending_payment", page: 1, pageSize: 1 });

  if (confirmed.isPending) {
    return (
      <div className="flex gap-4" aria-busy="true" aria-label="Carregando próxima viagem">
        <Skeleton className="h-28 w-36 shrink-0 rounded-card" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    );
  }
  if (confirmed.isError) return <QueryError compact error={confirmed.error} onRetry={() => void confirmed.refetch()} retrying={confirmed.isFetching} />;

  const next = confirmed.data.data.filter((reservation) => startOf(reservation) > openedAt).sort((a, b) => startOf(a) - startOf(b))[0];
  const awaiting = pending.data?.data[0];

  return (
    <div className="flex flex-col gap-4">
      {awaiting ? (
        <Link
          href={`/reservar/${awaiting.code}`}
          className="flex items-center gap-3 rounded-field border border-orange-500/45 bg-warning-100/70 px-4 py-3 text-warning-800 transition-colors hover:bg-warning-100"
        >
          <CreditCard aria-hidden="true" className="size-5 shrink-0" />
          <span className="flex-1 text-[0.95rem]">
            <strong className="font-semibold">{awaiting.listing.name}</strong> aguarda pagamento.
          </span>
          <span className="text-[0.92rem] font-semibold">Pagar</span>
        </Link>
      ) : null}
      {next ? (
        <Link href={`/conta/reservas/${next.code}`} className="group flex flex-col gap-4 rounded-card sm:flex-row">
          {next.listing.coverImage ? (
            <img src={next.listing.coverImage} alt="" className="aspect-[16/10] w-full shrink-0 rounded-card object-cover shadow-[var(--shadow-paper)] sm:w-44" />
          ) : null}
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[0.88rem] font-semibold uppercase tracking-wider text-terracotta-700">{formatRelative(new Date(startOf(next)))}</span>
            <span className="font-serif text-[1.3rem] font-bold leading-tight text-forest-900 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
              {next.listing.name}
            </span>
            <span className="flex items-center gap-1.5 text-[0.95rem] text-ink-soft">
              <CalendarDays aria-hidden="true" className="size-4 text-ink-muted" />
              {scheduleLabel(next)}
            </span>
            <span className="flex items-center gap-1.5 text-[0.95rem] text-ink-soft">
              <Users aria-hidden="true" className="size-4 text-ink-muted" />
              {peopleLabel(next)}
              {next.listing.destinationName ? ` · ${next.listing.destinationName}` : ""}
            </span>
            <span className="mt-1 inline-flex items-center gap-1 text-[0.95rem] font-semibold text-terracotta-700">
              Detalhes e comprovante
              <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>
      ) : (
        <EmptyState
          compact
          art="train"
          title="Nenhuma viagem marcada"
          description="Escolha um destino e garanta a próxima estadia ou experiência."
          action={
            <Link href="/explorar" className={buttonVariants({ variant: "primary", size: "sm" })}>
              Explorar destinos
            </Link>
          }
        />
      )}
    </div>
  );
}

export function NextTripSection() {
  return (
    <OverviewSection id="next-trip" title="Próxima viagem" action={{ href: "/conta/reservas", label: "Todas as reservas" }} span="half">
      <NextTripContent />
    </OverviewSection>
  );
}
