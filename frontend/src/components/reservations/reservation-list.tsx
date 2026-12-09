"use client";

import { reservationKinds, reservationStatuses, type ReservationKind, type ReservationStatus, type ReservationSummary } from "@viajar/contracts";
import { ArrowRight, CalendarDays, CreditCard, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatedList } from "@/components/motion/animated-list";
import { ReservationStatusBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { reservationKindLabel } from "@/features/reservations/format";
import { useReservationsQuery } from "@/features/reservations/hooks";
import { peopleLabel, scheduleLabel } from "@/features/reservations/schedule";
import { formatCents } from "@/lib/format";

const PAGE_SIZE = 8;

const statusTabs: { value: ReservationStatus | "all"; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "pending_payment", label: "Aguardando pagamento" },
  { value: "confirmed", label: "Confirmadas" },
  { value: "completed", label: "Concluídas" },
  { value: "cancelled", label: "Canceladas" },
];

function parseStatus(value: string | null): ReservationStatus | undefined {
  return reservationStatuses.find((status) => status === value);
}

function parseKind(value: string | null): ReservationKind | undefined {
  return reservationKinds.find((kind) => kind === value);
}

function ReservationRow({ reservation }: { reservation: ReservationSummary }) {
  const pending = reservation.status === "pending_payment";
  return (
    <article className="paper-light group relative flex flex-col overflow-hidden rounded-card border border-cream-500/80 shadow-[var(--shadow-paper)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] sm:flex-row">
      <div className="relative shrink-0 sm:w-52">
        {reservation.listing.coverImage ? (
          <img src={reservation.listing.coverImage} alt="" className="aspect-[16/9] h-full w-full object-cover sm:aspect-auto" />
        ) : (
          <div className="aspect-[16/9] h-full w-full bg-forest-100 sm:aspect-auto" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <ReservationStatusBadge status={reservation.status} />
          <span className="text-[0.88rem] font-semibold text-ink-muted">{reservationKindLabel[reservation.kind]}</span>
          <span className="ml-auto font-mono text-[0.85rem] font-semibold tracking-wider text-terracotta-700">{reservation.code}</span>
        </div>
        <h2 className="font-serif text-[1.3rem] font-bold leading-tight text-forest-900">
          <Link href={`/conta/reservas/${reservation.code}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {reservation.listing.name}
          </Link>
        </h2>
        <ul className="flex flex-col gap-1 text-[0.95rem] text-ink-soft sm:flex-row sm:flex-wrap sm:gap-x-5">
          <li className="flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-4 text-ink-muted" />
            {scheduleLabel(reservation)}
          </li>
          <li className="flex items-center gap-1.5">
            <Users aria-hidden="true" className="size-4 text-ink-muted" />
            {peopleLabel(reservation)}
          </li>
          {reservation.listing.destinationName ? <li className="text-ink-muted">{reservation.listing.destinationName}</li> : null}
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-cream-500 pt-3">
          <span className="font-serif text-lg font-bold tabular-nums text-forest-900">{formatCents(reservation.totalCents)}</span>
          {pending ? (
            <Link href={`/reservar/${reservation.code}`} className={`${buttonVariants({ variant: "primary", size: "sm" })} relative z-10`}>
              <CreditCard aria-hidden="true" />
              Pagar agora
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 text-[0.95rem] font-semibold text-terracotta-700">
              Ver detalhes
              <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Carregando reservas">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="paper-light flex flex-col overflow-hidden rounded-card border border-cream-500/80 sm:flex-row">
          <Skeleton className="aspect-[16/9] rounded-none sm:aspect-auto sm:h-40 sm:w-52" />
          <div className="flex flex-1 flex-col gap-3 p-5">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="mt-auto h-6 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReservationList() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const status = parseStatus(searchParams.get("status"));
  const kind = parseKind(searchParams.get("kind"));
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const query = useReservationsQuery({ status, kind, page, pageSize: PAGE_SIZE });
  const filtered = Boolean(status || kind);

  function hrefWith(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const search = next.toString();
    return search ? `${pathname}?${search}` : pathname;
  }

  function navigate(patch: Record<string, string | null>) {
    router.replace(hrefWith({ page: null, ...patch }), { scroll: false });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={status ?? "all"} onValueChange={(value) => navigate({ status: value === "all" ? null : value })}>
          <TabsList aria-label="Filtrar por situação" className="w-full lg:w-auto">
            {statusTabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="px-4">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Select value={kind ?? "all"} onValueChange={(value) => navigate({ kind: value === "all" ? null : value })}>
          <SelectTrigger aria-label="Filtrar por tipo" className="h-11 lg:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            <SelectItem value="lodging">Só hospedagens</SelectItem>
            <SelectItem value="experience">Só experiências</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {query.isPending ? (
        <ListSkeleton />
      ) : query.isError ? (
        <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />
      ) : query.data.data.length === 0 ? (
        filtered ? (
          <EmptyState
            art="compass"
            title="Nenhuma reserva com esses filtros"
            description="Tente outra situação ou tipo, ou limpe os filtros para ver todas."
            action={
              <Link href={pathname} className={buttonVariants({ variant: "paper" })}>
                Limpar filtros
              </Link>
            }
          />
        ) : (
          <EmptyState
            art="train"
            title="Sua primeira viagem começa aqui"
            description="Quando você reservar uma hospedagem ou experiência, ela aparece nesta lista com o comprovante e as próximas ações."
            action={
              <Link href="/explorar" className={buttonVariants({ variant: "primary" })}>
                Explorar o Paraná
              </Link>
            }
          />
        )
      ) : (
        <>
          <p className="text-[0.95rem] text-ink-muted" aria-live="polite">
            {query.data.meta.total === 1 ? "1 reserva" : `${query.data.meta.total} reservas`}
          </p>
          <AnimatedList
            items={query.data.data}
            getKey={(reservation) => reservation.id}
            renderItem={(reservation) => <ReservationRow reservation={reservation} />}
            className="flex flex-col gap-4"
          />
          {query.data.meta.totalPages > 1 ? (
            <Pagination page={page} totalPages={query.data.meta.totalPages} hrefFor={(target) => hrefWith({ page: target > 1 ? String(target) : null })} />
          ) : null}
        </>
      )}
    </div>
  );
}
