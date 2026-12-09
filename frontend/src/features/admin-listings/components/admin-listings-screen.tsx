"use client";

import type { AdminListing, ListingStatus } from "@viajar/contracts";
import { listingStatuses, listingTypes } from "@viajar/contracts";
import { BedDouble, ChevronRight, Tent } from "lucide-react";
import { useState } from "react";
import { AdminResults, MobileRecord } from "@/components/admin/admin-results";
import { ClearFiltersButton, FilterBar, SearchFilter, SelectFilter } from "@/components/admin/filter-bar";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { listingStatusMeta, ListingStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { formatDate, formatRelative } from "@/lib/format";
import type { ModerationAction } from "../api";
import { useAdminListingsQuery } from "../hooks";
import { listingTypeLabels } from "./listing-labels";
import { ListingDetailSheet } from "./listing-detail-sheet";
import { ModerationDialog } from "./moderation-dialog";

const PAGE_SIZE = 12;
const FILTER_KEYS = ["tipo", "status", "q"] as const;
const ALL_STATUSES = "todos";

const statusOptions = listingStatuses.map((value) => ({ value, label: listingStatusMeta[value].label }));
const typeOptions = listingTypes.map((value) => ({ value, label: listingTypeLabels[value] }));

function TypeLabel({ type }: { type: AdminListing["type"] }) {
  const Icon = type === "accommodation" ? BedDouble : Tent;
  return (
    <span className="inline-flex items-center gap-1.5 text-ink-soft">
      <Icon aria-hidden="true" className="size-4 text-moss-700" />
      {listingTypeLabels[type]}
    </span>
  );
}

export function AdminListingsScreen() {
  const filters = useUrlFilters(FILTER_KEYS);
  const statusParam = filters.values.status;
  const status: ListingStatus | undefined = statusParam === ALL_STATUSES ? undefined : (pickOption(statusParam, listingStatuses) ?? "pending_review");
  const type = pickOption(filters.values.tipo, listingTypes);
  const query = useAdminListingsQuery({ type, status, q: filters.values.q || undefined, page: filters.page, pageSize: PAGE_SIZE });
  const [selected, setSelected] = useState<AdminListing | null>(null);
  const [pending, setPending] = useState<{ listing: AdminListing; action: ModerationAction } | null>(null);

  const changeStatus = (value: ListingStatus | "") => {
    if (value === "") filters.update({ status: ALL_STATUSES });
    else filters.update({ status: value === "pending_review" ? "" : value });
  };

  const columns: DataTableColumn<AdminListing>[] = [
    {
      id: "name",
      header: "Anúncio",
      cell: (listing) => (
        <div className="flex min-w-0 flex-col">
          <span className="font-semibold text-forest-900">{listing.name}</span>
          <span className="text-[0.9rem] text-ink-muted">{listing.destination.name}</span>
        </div>
      ),
    },
    { id: "type", header: "Tipo", cell: (listing) => <TypeLabel type={listing.type} /> },
    { id: "partner", header: "Parceiro", cell: (listing) => <span className="text-ink-soft">{listing.partner.tradeName}</span> },
    { id: "updatedAt", header: "Atualizado", cell: (listing) => <span className="whitespace-nowrap text-ink-soft">{formatDate(listing.updatedAt)}</span> },
    { id: "status", header: "Situação", cell: (listing) => <ListingStatusBadge status={listing.status} /> },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (listing) => (
        <Button variant={listing.status === "pending_review" ? "secondary" : "paper"} size="sm" onClick={() => setSelected(listing)} aria-label={`Abrir ${listing.name}`}>
          {listing.status === "pending_review" ? "Analisar" : "Detalhes"}
        </Button>
      ),
    },
  ];

  const pendingDefault = !filters.active;

  return (
    <div className="flex flex-col gap-5">
      <FilterBar label="Filtrar anúncios">
        <SearchFilter label="Buscar" value={filters.values.q} onChange={(q) => filters.update({ q })} placeholder="Nome do anúncio ou parceiro" />
        <SelectFilter label="Situação" value={status ?? ""} onChange={changeStatus} options={statusOptions} allLabel="Todas as situações" />
        <SelectFilter label="Tipo" value={type ?? ""} onChange={(value) => filters.update({ tipo: value })} options={typeOptions} allLabel="Todos os tipos" />
        <ClearFiltersButton visible={filters.active} onClick={filters.clear} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(listing) => `${listing.type}-${listing.id}`}
        caption={status ? `Anúncios: ${listingStatusMeta[status].label}` : "Todos os anúncios"}
        noun={["anúncio", "anúncios"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        empty={
          pendingDefault
            ? {
                title: "Fila de moderação em dia",
                description: "Nenhum anúncio aguarda análise agora. Quando um parceiro enviar uma hospedagem ou experiência, ela aparece aqui primeiro.",
                art: "araucaria",
                action: (
                  <Button variant="paper" onClick={() => filters.update({ status: ALL_STATUSES })}>
                    Ver todos os anúncios
                  </Button>
                ),
              }
            : { title: "Nenhum anúncio cadastrado", description: "Os anúncios dos parceiros aparecem aqui assim que forem criados.", art: "compass" }
        }
        mobileCard={(listing) => (
          <MobileRecord onClick={() => setSelected(listing)} label={`Abrir ${listing.name}`}>
            <div className="flex items-center justify-between gap-2">
              <ListingStatusBadge status={listing.status} />
              <TypeLabel type={listing.type} />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-forest-900">{listing.name}</span>
                <span className="truncate text-[0.92rem] text-ink-muted">
                  {listing.partner.tradeName} · {formatRelative(listing.updatedAt)}
                </span>
              </div>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
            </div>
          </MobileRecord>
        )}
      />
      <ListingDetailSheet
        listing={selected}
        onOpenChange={(open) => !open && setSelected(null)}
        onAction={(action) => selected && setPending({ listing: selected, action })}
      />
      <ModerationDialog
        listing={pending?.listing ?? null}
        action={pending?.action ?? null}
        onClose={() => setPending(null)}
        onDone={() => {
          setPending(null);
          setSelected(null);
        }}
      />
    </div>
  );
}
