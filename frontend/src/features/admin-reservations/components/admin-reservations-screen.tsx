"use client";

import { reservationKinds, reservationStatuses, type ReservationSummary } from "@viajar/contracts";
import { BedDouble, Tent } from "lucide-react";
import { optionsFrom, optionsFromMeta, reservationKindLabels } from "@/components/admin/admin-labels";
import { AdminResults, MobileRecord } from "@/components/admin/admin-results";
import { ClearFiltersButton, FilterBar, PeriodFilter, SearchFilter, SelectFilter } from "@/components/admin/filter-bar";
import { validPeriod } from "@/components/admin/period";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { ReservationStatusBadge, reservationStatusMeta } from "@/components/ui/badge";
import type { DataTableColumn } from "@/components/ui/data-table";
import { formatCents, formatDate, formatDateTime, pluralize } from "@/lib/format";
import { useAdminReservationsQuery } from "../hooks";

const PAGE_SIZE = 20;
const FILTER_KEYS = ["codigo", "situacao", "tipo", "de", "ate"] as const;

function KindLabel({ reservation }: { reservation: ReservationSummary }) {
  const Icon = reservation.kind === "lodging" ? BedDouble : Tent;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ink-soft">
      <Icon aria-hidden="true" className="size-4 text-moss-700" />
      {reservationKindLabels[reservation.kind]}
    </span>
  );
}

function ServicePeriod({ reservation }: { reservation: ReservationSummary }) {
  if (reservation.kind === "lodging" && reservation.checkIn && reservation.checkOut) {
    return (
      <span className="whitespace-nowrap">
        {formatDate(reservation.checkIn)} a {formatDate(reservation.checkOut)}
        <span className="block text-[0.88rem] text-ink-muted">
          {[reservation.nights ? pluralize(reservation.nights, "noite", "noites") : null, pluralize(reservation.guests, "pessoa", "pessoas")].filter(Boolean).join(" · ")}
        </span>
      </span>
    );
  }
  if (reservation.startsAt) {
    return (
      <span className="whitespace-nowrap">
        {formatDateTime(reservation.startsAt)}
        <span className="block text-[0.88rem] text-ink-muted">{pluralize(reservation.guests, "pessoa", "pessoas")}</span>
      </span>
    );
  }
  return <span className="text-ink-muted">—</span>;
}

export function AdminReservationsScreen() {
  const filters = useUrlFilters(FILTER_KEYS);
  const status = pickOption(filters.values.situacao, reservationStatuses);
  const kind = pickOption(filters.values.tipo, reservationKinds);
  const period = validPeriod(filters.values.de, filters.values.ate);
  const query = useAdminReservationsQuery({ code: filters.values.codigo || undefined, status, kind, ...period, page: filters.page, pageSize: PAGE_SIZE });

  const columns: DataTableColumn<ReservationSummary>[] = [
    { id: "code", header: "Código", cell: (row) => <span className="whitespace-nowrap font-mono text-[0.92rem] font-semibold text-forest-900">{row.code}</span> },
    {
      id: "listing",
      header: "Anúncio",
      className: "min-w-[15rem]",
      cell: (row) => (
        <div className="flex min-w-0 flex-col">
          <span className="font-semibold text-forest-900">{row.listing.name}</span>
          <span className="text-[0.88rem] text-ink-muted">{[row.listing.partnerTradeName, row.listing.destinationName].filter(Boolean).join(" · ")}</span>
        </div>
      ),
    },
    { id: "kind", header: "Tipo", cell: (row) => <KindLabel reservation={row} /> },
    {
      id: "customer",
      header: "Cliente",
      cell: (row) =>
        row.customer ? (
          <div className="flex flex-col">
            <span className="text-forest-900">{row.customer.name}</span>
            <span className="text-[0.88rem] text-ink-muted">{row.customer.email}</span>
          </div>
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
    { id: "period", header: "Uso", cell: (row) => <ServicePeriod reservation={row} /> },
    { id: "total", header: "Total", align: "end", cell: (row) => <span className="whitespace-nowrap font-semibold tabular-nums text-forest-900">{formatCents(row.totalCents)}</span> },
    { id: "status", header: "Situação", cell: (row) => <ReservationStatusBadge status={row.status} /> },
    { id: "createdAt", header: "Criada em", cell: (row) => <span className="whitespace-nowrap text-ink-soft">{formatDate(row.createdAt)}</span> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <FilterBar>
        <SearchFilter label="Código" value={filters.values.codigo} onChange={(codigo) => filters.update({ codigo })} placeholder="VJ-ABC123" transform={(value) => value.toUpperCase()} className="lg:min-w-48 lg:flex-none" />
        <SelectFilter label="Situação" value={status ?? ""} onChange={(situacao) => filters.update({ situacao })} options={optionsFromMeta(reservationStatusMeta)} allLabel="Todas" />
        <SelectFilter label="Tipo" value={kind ?? ""} onChange={(tipo) => filters.update({ tipo })} options={optionsFrom(reservationKindLabels)} />
        <PeriodFilter from={filters.values.de} to={filters.values.ate} onChange={({ from, to }) => filters.update({ de: from, ate: to })} />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <p className="-mt-2 text-[0.9rem] text-ink-muted">O período considera a data de entrada da hospedagem ou o dia da experiência.</p>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Reservas da plataforma"
        noun={["reserva", "reservas"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        empty={{ title: "Nenhuma reserva ainda", description: "As reservas feitas pelos turistas aparecem aqui.", art: "train" }}
        mobileCard={(row) => (
          <MobileRecord>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[0.92rem] font-semibold text-forest-900">{row.code}</span>
              <ReservationStatusBadge status={row.status} />
            </div>
            <p className="font-semibold text-forest-900">{row.listing.name}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.92rem] text-ink-soft">
              <KindLabel reservation={row} />
              <ServicePeriod reservation={row} />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-cream-300 pt-2 text-[0.92rem]">
              <span className="truncate text-ink-muted">{row.customer?.name ?? "—"}</span>
              <span className="font-semibold tabular-nums text-forest-900">{formatCents(row.totalCents)}</span>
            </div>
          </MobileRecord>
        )}
      />
    </div>
  );
}
