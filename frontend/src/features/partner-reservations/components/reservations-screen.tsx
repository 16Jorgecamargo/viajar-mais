"use client";

import { reservationStatuses, type ReservationStatus, type ReservationSummary } from "@viajar/contracts";
import { BedDouble, ChevronRight, Tent } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { usePartnerAccess } from "@/components/partner/use-partner-access";
import { ReservationStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { reservationStatusMeta } from "@/components/ui/badge";
import { useAccommodationsQuery, useExperiencesQuery } from "@/features/partner-listings/hooks";
import { formatCents, pluralize } from "@/lib/format";
import { usePartnerReservationsQuery } from "../hooks";
import { CancelReservationDialog } from "./cancel-reservation-dialog";
import { ReservationDrawer } from "./reservation-drawer";
import { reservationPeople, reservationWhen } from "./reservation-format";

const PAGE_SIZE = 15;
const ALL = "all";
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function readDate(value: string | null): string | undefined {
  return value && datePattern.test(value) ? value : undefined;
}

function readPage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function KindIcon({ kind }: { kind: ReservationSummary["kind"] }) {
  const Icon = kind === "lodging" ? BedDouble : Tent;
  return <Icon aria-hidden="true" className="size-4 shrink-0 text-moss-700" />;
}

export function ReservationsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const access = usePartnerAccess();
  const statusParam = searchParams.get("status");
  const status = (reservationStatuses as readonly string[]).includes(statusParam ?? "") ? (statusParam as ReservationStatus) : undefined;
  const listingId = searchParams.get("anuncio") ?? undefined;
  const from = readDate(searchParams.get("de"));
  const to = readDate(searchParams.get("ate"));
  const page = readPage(searchParams.get("pagina"));
  const query = usePartnerReservationsQuery({ status, listingId, from, to, page, pageSize: PAGE_SIZE });
  const accommodations = useAccommodationsQuery({ status: undefined, page: 1, pageSize: 50 }, access.lodging);
  const experiences = useExperiencesQuery({ status: undefined, page: 1, pageSize: 50 }, access.experience);
  const [selected, setSelected] = useState<ReservationSummary | null>(null);
  const [cancelling, setCancelling] = useState<ReservationSummary | null>(null);
  const filtered = Boolean(status || listingId || from || to);

  const setParams = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === "") params.delete(key);
      else params.set(key, value);
    }
    if (!("pagina" in patch)) params.delete("pagina");
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const current = selected ? (rows.find((row) => row.code === selected.code) ?? selected) : null;

  const columns: DataTableColumn<ReservationSummary>[] = [
    {
      id: "code",
      header: "Reserva",
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-semibold tabular-nums text-forest-900">{row.code}</span>
          <span className="text-[0.88rem] text-ink-muted">{row.customer?.name ?? "Cliente removido"}</span>
        </div>
      ),
    },
    {
      id: "listing",
      header: "Anúncio",
      cell: (row) => (
        <span className="inline-flex max-w-64 items-center gap-1.5 text-ink-soft">
          <KindIcon kind={row.kind} />
          <span className="truncate">{row.listing.name}</span>
        </span>
      ),
    },
    {
      id: "when",
      header: "Quando",
      cell: (row) => (
        <div className="flex flex-col whitespace-nowrap">
          <span className="text-forest-900">{reservationWhen(row)}</span>
          <span className="text-[0.88rem] text-ink-muted">{reservationPeople(row)}</span>
        </div>
      ),
    },
    { id: "total", header: "Valor", align: "end", cell: (row) => <span className="font-semibold tabular-nums text-forest-900">{formatCents(row.totalCents)}</span> },
    { id: "status", header: "Situação", cell: (row) => <ReservationStatusBadge status={row.status} /> },
    {
      id: "open",
      header: <span className="sr-only">Detalhes</span>,
      align: "end",
      cell: (row) => (
        <Button variant="paper" size="sm" onClick={() => setSelected(row)} aria-label={`Abrir reserva ${row.code}`}>
          Detalhes
        </Button>
      ),
    },
  ];

  let body;
  if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (!query.isPending && rows.length === 0) {
    body = (
      <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
        <EmptyState
          art={filtered ? "compass" : "gralha"}
          title={filtered ? "Nenhuma reserva com estes filtros" : "Nenhuma reserva recebida ainda"}
          description={filtered ? "Ajuste os filtros ou limpe-os para ver todas as reservas." : "Quando um viajante reservar um dos seus anúncios publicados, a reserva aparece aqui."}
          action={
            filtered ? (
              <Button variant="paper" onClick={() => setParams({ status: undefined, anuncio: undefined, de: undefined, ate: undefined })}>
                Limpar filtros
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  } else {
    body = (
      <>
        <DataTable columns={columns} rows={rows} getRowId={(row) => row.id} caption="Reservas recebidas" loading={query.isPending} className="hidden md:block" />
        <ul className="flex flex-col gap-3 md:hidden" aria-busy={query.isPending || undefined}>
          {query.isPending
            ? [0, 1, 2].map((index) => <Skeleton key={index} className="h-28 rounded-card" />)
            : rows.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(row)}
                    className="flex w-full items-center gap-3 rounded-card border border-cream-500/80 bg-cream-50 p-4 text-left shadow-[var(--shadow-paper)] transition-colors hover:bg-cream-100"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold tabular-nums text-forest-900">{row.code}</span>
                        <ReservationStatusBadge status={row.status} />
                      </div>
                      <span className="inline-flex items-center gap-1.5 truncate text-ink-soft">
                        <KindIcon kind={row.kind} />
                        <span className="truncate">{row.listing.name}</span>
                      </span>
                      <span className="text-[0.92rem] text-ink-muted">
                        {reservationWhen(row)} · {row.customer?.name ?? "Cliente removido"}
                      </span>
                      <span className="font-semibold tabular-nums text-forest-900">{formatCents(row.totalCents)}</span>
                    </div>
                    <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                  </button>
                </li>
              ))}
        </ul>
      </>
    );
  }

  const accommodationItems = access.lodging ? (accommodations.data?.data ?? []) : [];
  const experienceItems = access.experience ? (experiences.data?.data ?? []) : [];

  return (
    <div className="flex flex-col gap-5">
      <form
        className="paper-light grid gap-4 rounded-sheet border border-cream-500/80 p-4 shadow-[var(--shadow-paper)] sm:grid-cols-2 sm:p-5 lg:grid-cols-4"
        aria-label="Filtros de reservas"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-status">Situação</Label>
          <Select value={status ?? ALL} onValueChange={(value) => setParams({ status: value === ALL ? undefined : value })}>
            <SelectTrigger id="filter-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas</SelectItem>
              {reservationStatuses.map((item) => (
                <SelectItem key={item} value={item}>
                  {reservationStatusMeta[item].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-listing">Anúncio</Label>
          <Select value={listingId ?? ALL} onValueChange={(value) => setParams({ anuncio: value === ALL ? undefined : value })}>
            <SelectTrigger id="filter-listing">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos os anúncios</SelectItem>
              {accommodationItems.length > 0 ? (
                <SelectGroup>
                  <SelectLabel>Hospedagens</SelectLabel>
                  {accommodationItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : null}
              {experienceItems.length > 0 ? (
                <SelectGroup>
                  <SelectLabel>Experiências</SelectLabel>
                  {experienceItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : null}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-from">Data a partir de</Label>
          <Input id="filter-from" type="date" value={from ?? ""} max={to} onChange={(event) => setParams({ de: event.target.value || undefined })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-to">Até</Label>
          <Input id="filter-to" type="date" value={to ?? ""} min={from} onChange={(event) => setParams({ ate: event.target.value || undefined })} />
        </div>
      </form>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.95rem] text-ink-muted" aria-live="polite">
          {meta ? pluralize(meta.total, "reserva encontrada", "reservas encontradas") : "Carregando reservas…"}
        </p>
        {filtered ? (
          <Button variant="link" onClick={() => setParams({ status: undefined, anuncio: undefined, de: undefined, ate: undefined })}>
            Limpar filtros
          </Button>
        ) : null}
      </div>
      {body}
      {meta && meta.totalPages > 1 ? <Pagination page={page} totalPages={meta.totalPages} onPageChange={(next) => setParams({ pagina: next > 1 ? String(next) : undefined })} /> : null}
      <ReservationDrawer
        reservation={current}
        onOpenChange={(open) => !open && setSelected(null)}
        onCancel={(reservation) => {
          setSelected(null);
          setCancelling(reservation);
        }}
      />
      <CancelReservationDialog reservation={cancelling} onOpenChange={(open) => !open && setCancelling(null)} />
    </div>
  );
}
