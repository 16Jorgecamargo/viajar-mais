"use client";

import type { CouponAnalyticsRow } from "@viajar/contracts";
import { BadgeCheck, HandCoins, TicketPercent, Wallet } from "lucide-react";
import { MobileRecord } from "@/components/admin/admin-results";
import { ClearFiltersButton, FilterBar, PeriodFilter } from "@/components/admin/filter-bar";
import { validPeriod } from "@/components/admin/period";
import { StatCard } from "@/components/admin/stat-card";
import { useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatCents, formatDate, formatNumber } from "@/lib/format";
import { useCouponAnalyticsQuery } from "../hooks";

const FILTER_KEYS = ["de", "ate"] as const;

function rank(rows: CouponAnalyticsRow[]): CouponAnalyticsRow[] {
  return [...rows].sort((a, b) => b.reservations - a.reservations || b.netCents - a.netCents || a.code.localeCompare(b.code));
}

function periodLabel(from?: string, to?: string): string {
  if (from && to) return `de ${formatDate(from)} a ${formatDate(to)}`;
  if (from) return `a partir de ${formatDate(from)}`;
  if (to) return `até ${formatDate(to)}`;
  return "desde o início";
}

function CouponLabel({ row }: { row: CouponAnalyticsRow }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-mono font-semibold tracking-wide text-forest-900">{row.code}</span>
        {row.personal ? <Badge tone="info">Pessoal</Badge> : null}
        {row.active ? null : <Badge>Inativo</Badge>}
      </span>
      <span className="line-clamp-1 max-w-[30ch] text-[0.88rem] text-ink-muted">{row.description}</span>
    </div>
  );
}

function Money({ cents, tone }: { cents: number; tone?: "danger" | "strong" }) {
  return (
    <span className={cn("whitespace-nowrap tabular-nums", tone === "danger" ? "text-terracotta-700" : tone === "strong" ? "font-semibold text-forest-900" : "text-ink-soft")}>
      {tone === "danger" && cents > 0 ? "−" : ""}
      {formatCents(cents)}
    </span>
  );
}

const columns: DataTableColumn<CouponAnalyticsRow>[] = [
  { id: "coupon", header: "Cupom", cell: (row) => <CouponLabel row={row} /> },
  { id: "reservations", header: "Reservas", align: "end", cell: (row) => <span className="font-semibold tabular-nums text-forest-900">{formatNumber(row.reservations)}</span> },
  { id: "paid", header: "Pagas", align: "end", cell: (row) => <span className="tabular-nums text-ink-soft">{formatNumber(row.paidReservations)}</span> },
  { id: "cancelled", header: "Canceladas", align: "end", cell: (row) => <span className="tabular-nums text-ink-soft">{formatNumber(row.cancelledReservations)}</span> },
  { id: "conversion", header: "Conversão", align: "end", cell: (row) => <span className="tabular-nums text-ink-soft">{row.conversionPercent}%</span> },
  { id: "discount", header: "Desconto", align: "end", cell: (row) => <Money cents={row.discountCents} /> },
  { id: "gross", header: "Bruto", align: "end", cell: (row) => <Money cents={row.grossCents} /> },
  { id: "refunded", header: "Reembolsos", align: "end", cell: (row) => <Money cents={row.refundedCents} tone="danger" /> },
  { id: "net", header: "Líquido", align: "end", cell: (row) => <Money cents={row.netCents} tone="strong" /> },
];

function AnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Carregando resultados dos cupons">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-28 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-card" />
    </div>
  );
}

export function CouponAnalyticsTab() {
  const filters = useUrlFilters(FILTER_KEYS);
  const period = validPeriod(filters.values.de, filters.values.ate);
  const query = useCouponAnalyticsQuery(period);
  const report = query.data;
  const rows = report ? rank(report.rows) : [];
  const caption = `Resultados por cupom ${periodLabel(period.from, period.to)}`;

  const body = () => {
    if (query.isPending) return <AnalyticsSkeleton />;
    if (query.isError && !report) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
    if (!report || report.totals.reservations === 0) {
      return (
        <div className="rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]">
          <EmptyState
            art="map"
            title={filters.active ? "Nenhuma reserva com cupom no período" : "Nenhuma reserva usou cupom ainda"}
            description={filters.active ? "Escolha outro período ou veja os resultados desde o início." : "Quando um turista aplicar um cupom no checkout, os números aparecem aqui."}
            action={
              filters.active ? (
                <Button variant="secondary" onClick={filters.clear}>
                  Ver desde o início
                </Button>
              ) : undefined
            }
          />
        </div>
      );
    }
    return (
      <div className={cn("flex flex-col gap-5 transition-opacity", query.isFetching && "opacity-60")}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Reservas com cupom" value={formatNumber(report.totals.reservations)} icon={TicketPercent} />
          <StatCard
            label="Pagas"
            value={formatNumber(report.totals.paidReservations)}
            icon={BadgeCheck}
            detail={`${Math.round((report.totals.paidReservations / report.totals.reservations) * 100)}% das reservas`}
          />
          <StatCard label="Desconto concedido" value={formatCents(report.totals.discountCents)} icon={HandCoins} detail={`Sobre ${formatCents(report.totals.grossCents)} brutos`} />
          <StatCard label="Receita líquida" value={formatCents(report.totals.netCents)} icon={Wallet} emphasis detail="Pago menos reembolsos" />
        </div>
        <DataTable className="hidden md:block" columns={columns} rows={rows} getRowId={(row) => row.couponId} caption={caption} showCaption />
        <ol className="flex flex-col gap-3 md:hidden" aria-label={caption}>
          {rows.map((row) => (
            <li key={row.couponId}>
              <MobileRecord>
                <div className="flex items-start justify-between gap-3">
                  <CouponLabel row={row} />
                  <span className="shrink-0 text-right">
                    <span className="block font-serif text-[1.35rem] font-bold leading-none tabular-nums text-forest-900">{formatNumber(row.reservations)}</span>
                    <span className="text-[0.82rem] text-ink-muted">{row.reservations === 1 ? "reserva" : "reservas"}</span>
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-cream-300 pt-2 text-[0.9rem]">
                  <dt className="text-ink-muted">Pagas</dt>
                  <dd className="text-right tabular-nums text-ink-soft">
                    {formatNumber(row.paidReservations)} · {row.conversionPercent}%
                  </dd>
                  <dt className="text-ink-muted">Canceladas</dt>
                  <dd className="text-right tabular-nums text-ink-soft">{formatNumber(row.cancelledReservations)}</dd>
                  <dt className="text-ink-muted">Desconto</dt>
                  <dd className="text-right">
                    <Money cents={row.discountCents} />
                  </dd>
                  <dt className="text-ink-muted">Bruto</dt>
                  <dd className="text-right">
                    <Money cents={row.grossCents} />
                  </dd>
                  <dt className="text-ink-muted">Reembolsos</dt>
                  <dd className="text-right">
                    <Money cents={row.refundedCents} tone="danger" />
                  </dd>
                  <dt className="font-semibold text-forest-900">Líquido</dt>
                  <dd className="text-right">
                    <Money cents={row.netCents} tone="strong" />
                  </dd>
                </dl>
              </MobileRecord>
            </li>
          ))}
        </ol>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <FilterBar label="Período dos resultados">
        <PeriodFilter from={filters.values.de} to={filters.values.ate} onChange={(next) => filters.update({ de: next.from, ate: next.to })} />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <p className="text-[0.95rem] text-ink-muted">
        Reservas feitas com cupom {periodLabel(period.from, period.to)}, da que mais usou para a que menos usou. Conversão é a parte das reservas que chegou a ser paga.
      </p>
      {body()}
    </div>
  );
}
