"use client";

import { paymentMethods, paymentStatuses, paymentTypes, type AdminTransaction } from "@viajar/contracts";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { optionsFrom, optionsFromMeta, paymentMethodLabels, paymentTypeLabels } from "@/components/admin/admin-labels";
import { AdminResults, MobileRecord } from "@/components/admin/admin-results";
import { ClearFiltersButton, FilterBar, PeriodFilter, SelectFilter } from "@/components/admin/filter-bar";
import { validPeriod } from "@/components/admin/period";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge, paymentStatusMeta } from "@/components/ui/badge";
import type { DataTableColumn } from "@/components/ui/data-table";
import { maskedCard } from "@/features/payments/card-format";
import { cn } from "@/lib/cn";
import { formatCents, formatDateTime } from "@/lib/format";
import { useAdminTransactionsQuery } from "../hooks";

const PAGE_SIZE = 20;
const FILTER_KEYS = ["tipo", "situacao", "metodo", "de", "ate"] as const;

function TypeLabel({ row }: { row: AdminTransaction }) {
  const refund = row.type === "refund";
  const Icon = refund ? ArrowUpRight : ArrowDownLeft;
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-medium", refund ? "text-terracotta-700" : "text-moss-800")}>
      <Icon aria-hidden="true" className="size-4" />
      {paymentTypeLabels[row.type]}
    </span>
  );
}

function Amount({ row }: { row: AdminTransaction }) {
  return (
    <span className={cn("whitespace-nowrap font-semibold tabular-nums", row.type === "refund" ? "text-terracotta-700" : "text-forest-900", row.status === "declined" && "text-ink-muted line-through")}>
      {row.type === "refund" ? "−" : ""}
      {formatCents(row.amountCents)}
    </span>
  );
}

export function AdminTransactionsScreen() {
  const filters = useUrlFilters(FILTER_KEYS);
  const type = pickOption(filters.values.tipo, paymentTypes);
  const status = pickOption(filters.values.situacao, paymentStatuses);
  const method = pickOption(filters.values.metodo, paymentMethods);
  const period = validPeriod(filters.values.de, filters.values.ate);
  const query = useAdminTransactionsQuery({ type, status, method, ...period, page: filters.page, pageSize: PAGE_SIZE });

  const columns: DataTableColumn<AdminTransaction>[] = [
    {
      id: "reference",
      header: "Referência",
      cell: (row) => (
        <div className="flex flex-col">
          <span className="whitespace-nowrap font-mono text-[0.9rem] font-semibold text-forest-900">{row.reference}</span>
          <span className="font-mono text-[0.85rem] text-ink-muted">{row.reservationCode}</span>
        </div>
      ),
    },
    { id: "type", header: "Tipo", cell: (row) => <TypeLabel row={row} /> },
    {
      id: "method",
      header: "Método",
      cell: (row) => (
        <span className="whitespace-nowrap text-ink-soft">
          {paymentMethodLabels[row.method]}
          {row.cardLastDigits ? <span className="block text-[0.85rem] text-ink-muted">{maskedCard(row.cardLastDigits, row.cardBrand)}</span> : null}
        </span>
      ),
    },
    {
      id: "customer",
      header: "Cliente",
      cell: (row) => (
        <div className="flex flex-col">
          <span className="text-forest-900">{row.customer.name}</span>
          <span className="text-[0.88rem] text-ink-muted">{row.customer.email}</span>
        </div>
      ),
    },
    {
      id: "status",
      header: "Situação",
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <Badge tone={paymentStatusMeta[row.status].tone}>{paymentStatusMeta[row.status].label}</Badge>
          {row.failureReason ? <span className="max-w-56 text-[0.85rem] text-danger-700">{row.failureReason}</span> : null}
        </div>
      ),
    },
    { id: "amount", header: "Valor", align: "end", cell: (row) => <Amount row={row} /> },
    { id: "processedAt", header: "Processada em", cell: (row) => <span className="whitespace-nowrap text-ink-soft">{formatDateTime(row.processedAt)}</span> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <FilterBar>
        <SelectFilter label="Tipo" value={type ?? ""} onChange={(tipo) => filters.update({ tipo })} options={optionsFrom(paymentTypeLabels)} />
        <SelectFilter label="Situação" value={status ?? ""} onChange={(situacao) => filters.update({ situacao })} options={optionsFromMeta(paymentStatusMeta)} allLabel="Todas" />
        <SelectFilter label="Método" value={method ?? ""} onChange={(metodo) => filters.update({ metodo })} options={optionsFrom(paymentMethodLabels)} />
        <PeriodFilter from={filters.values.de} to={filters.values.ate} onChange={({ from, to }) => filters.update({ de: from, ate: to })} />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Transações simuladas"
        noun={["transação", "transações"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        empty={{ title: "Nenhuma transação simulada", description: "Pagamentos e estornos de demonstração aparecem aqui assim que acontecerem." }}
        mobileCard={(row) => (
          <MobileRecord>
            <div className="flex items-center justify-between gap-2">
              <TypeLabel row={row} />
              <Badge tone={paymentStatusMeta[row.status].tone}>{paymentStatusMeta[row.status].label}</Badge>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-[0.9rem] text-forest-900">{row.reservationCode}</span>
              <Amount row={row} />
            </div>
            <p className="text-[0.9rem] text-ink-muted">
              {paymentMethodLabels[row.method]} · {row.customer.name} · {formatDateTime(row.processedAt)}
            </p>
          </MobileRecord>
        )}
      />
    </div>
  );
}
