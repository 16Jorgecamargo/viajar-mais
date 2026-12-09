"use client";

import { MAX_REPORT_DAYS, type FinancialReportRow, type ReservationReportRow } from "@viajar/contracts";
import { differenceInCalendarDays, parseISO, startOfMonth, startOfYear, subDays, subMonths } from "date-fns";
import { Download } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { paymentMethodLabels, paymentTypeLabels, reservationKindLabels } from "@/components/admin/admin-labels";
import { MobileRecord } from "@/components/admin/admin-results";
import { ColumnChart } from "@/components/admin/charts";
import { FilterBar, PeriodFilter } from "@/components/admin/filter-bar";
import { SectionCard } from "@/components/admin/section-card";
import { useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge, ReservationStatusBadge, paymentStatusMeta } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/cn";
import { formatCents, formatDate, formatDateTime, formatNumber, pluralize, toIsoDate } from "@/lib/format";
import { useDownloadReportMutation, useFinancialReportQuery, useReservationReportQuery } from "../hooks";
import type { ReportKind, ReportPeriod } from "../keys";

const FILTER_KEYS = ["relatorio", "de", "ate"] as const;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" });
const compactCurrency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });

function defaultPeriod(): ReportPeriod {
  const today = new Date();
  return { from: toIsoDate(startOfMonth(subMonths(today, 5))), to: toIsoDate(today) };
}

function presets(): { id: string; label: string; period: ReportPeriod }[] {
  const today = new Date();
  return [
    { id: "30d", label: "Últimos 30 dias", period: { from: toIsoDate(subDays(today, 29)), to: toIsoDate(today) } },
    { id: "6m", label: "Últimos 6 meses", period: defaultPeriod() },
    { id: "year", label: "Este ano", period: { from: toIsoDate(startOfYear(today)), to: toIsoDate(today) } },
  ];
}

function periodError(period: ReportPeriod): string | null {
  if (!ISO_DATE.test(period.from) || !ISO_DATE.test(period.to)) return "Escolha o início e o fim do período.";
  if (period.to < period.from) return "O fim do período precisa ser depois do início.";
  if (differenceInCalendarDays(parseISO(period.to), parseISO(period.from)) + 1 > MAX_REPORT_DAYS) return `O período pode ter no máximo ${MAX_REPORT_DAYS} dias.`;
  return null;
}

function Totals({ items }: { items: { label: string; value: string; tone?: "danger" | "default" }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-1 rounded-card border border-cream-500/80 bg-cream-50 px-4 py-3 shadow-[var(--shadow-paper)]">
          <dt className="text-[0.9rem] font-semibold text-ink-soft">{item.label}</dt>
          <dd className={cn("font-serif text-[1.55rem] font-bold leading-tight tabular-nums", item.tone === "danger" ? "text-terracotta-700" : "text-forest-900")}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReportSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Gerando relatório">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-20 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-card" />
    </div>
  );
}

function ReportBody({ query, children, isEmpty, emptyTitle }: { query: { isPending: boolean; isError: boolean; data: unknown; error: unknown; isFetching: boolean; refetch: () => unknown }; children: ReactNode; isEmpty: boolean; emptyTitle: string }) {
  if (query.isPending) return <ReportSkeleton />;
  if (query.isError && !query.data) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  if (isEmpty) {
    return (
      <div className="rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]">
        <EmptyState art="map" title={emptyTitle} description="Escolha outro período ou um dos atalhos acima." />
      </div>
    );
  }
  return <div className={cn("flex flex-col gap-5 transition-opacity", query.isFetching && "opacity-60")}>{children}</div>;
}

const reservationColumns: DataTableColumn<ReservationReportRow>[] = [
  { id: "code", header: "Código", cell: (row) => <span className="whitespace-nowrap font-mono text-[0.9rem] font-semibold text-forest-900">{row.code}</span> },
  {
    id: "listing",
    header: "Anúncio",
    cell: (row) => (
      <div className="flex flex-col">
        <span className="text-forest-900">{row.listingName}</span>
        <span className="text-[0.85rem] text-ink-muted">
          {reservationKindLabels[row.kind]} · {row.partnerName}
        </span>
      </div>
    ),
  },
  { id: "guest", header: "Cliente", cell: (row) => <span className="text-ink-soft">{row.guestName}</span> },
  {
    id: "date",
    header: "Uso",
    cell: (row) => <span className="whitespace-nowrap text-ink-soft">{row.serviceDate ? `${formatDate(row.serviceDate)}${row.checkOut && row.checkOut !== row.serviceDate ? ` a ${formatDate(row.checkOut)}` : ""}` : "—"}</span>,
  },
  { id: "status", header: "Situação", cell: (row) => <ReservationStatusBadge status={row.status} /> },
  { id: "total", header: "Total", align: "end", cell: (row) => <span className="whitespace-nowrap font-semibold tabular-nums">{formatCents(row.totalCents)}</span> },
  { id: "refund", header: "Reembolso", align: "end", cell: (row) => <span className="whitespace-nowrap tabular-nums text-ink-soft">{row.refundCents > 0 ? formatCents(row.refundCents) : "—"}</span> },
];

const financialColumns: DataTableColumn<FinancialReportRow>[] = [
  {
    id: "reference",
    header: "Referência",
    cell: (row) => (
      <div className="flex flex-col">
        <span className="whitespace-nowrap font-mono text-[0.9rem] font-semibold text-forest-900">{row.reference}</span>
        <span className="font-mono text-[0.82rem] text-ink-muted">{row.reservationCode}</span>
      </div>
    ),
  },
  { id: "listing", header: "Anúncio", cell: (row) => <span className="text-ink-soft">{row.listingName}</span> },
  { id: "type", header: "Tipo", cell: (row) => <span className={row.type === "refund" ? "font-medium text-terracotta-700" : "font-medium text-moss-800"}>{paymentTypeLabels[row.type]}</span> },
  { id: "method", header: "Método", cell: (row) => <span className="whitespace-nowrap text-ink-soft">{paymentMethodLabels[row.method as keyof typeof paymentMethodLabels] ?? row.method}</span> },
  {
    id: "status",
    header: "Situação",
    cell: (row) => {
      const meta = paymentStatusMeta[row.status as keyof typeof paymentStatusMeta];
      return meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : <Badge>{row.status}</Badge>;
    },
  },
  { id: "amount", header: "Valor", align: "end", cell: (row) => <span className={cn("whitespace-nowrap font-semibold tabular-nums", row.type === "refund" && "text-terracotta-700")}>{row.type === "refund" ? "−" : ""}{formatCents(row.amountCents)}</span> },
  { id: "processedAt", header: "Processada em", cell: (row) => <span className="whitespace-nowrap text-ink-soft">{formatDateTime(row.processedAt)}</span> },
];

function ReservationReportView({ period, enabled }: { period: ReportPeriod; enabled: boolean }) {
  const query = useReservationReportQuery(period, enabled);
  const report = query.data;
  return (
    <ReportBody query={query} isEmpty={Boolean(report && report.rows.length === 0)} emptyTitle="Nenhuma reserva no período">
      {report ? (
        <>
          <Totals
            items={[
              { label: "Reservas", value: formatNumber(report.totals.count.total) },
              { label: "Confirmadas e concluídas", value: formatNumber(report.totals.count.confirmed + report.totals.count.completed) },
              { label: "Valor bruto", value: formatCents(report.totals.grossCents) },
              { label: "Reembolsos", value: formatCents(report.totals.refundCents), tone: "danger" },
            ]}
          />
          <DataTable className="hidden md:block" columns={reservationColumns} rows={report.rows} getRowId={(row) => row.id} caption={`Reservas de ${formatDate(report.from)} a ${formatDate(report.to)}`} showCaption />
          <ul className="flex flex-col gap-3 md:hidden" aria-label={`Reservas de ${formatDate(report.from)} a ${formatDate(report.to)}`}>
            {report.rows.map((row) => (
              <li key={row.id}>
                <MobileRecord>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[0.9rem] font-semibold text-forest-900">{row.code}</span>
                    <ReservationStatusBadge status={row.status} />
                  </div>
                  <p className="font-semibold text-forest-900">{row.listingName}</p>
                  <p className="text-[0.9rem] text-ink-muted">
                    {row.guestName}
                    {row.serviceDate ? ` · ${formatDate(row.serviceDate)}` : ""}
                  </p>
                  <div className="flex justify-between border-t border-cream-300 pt-2 text-[0.92rem]">
                    <span className="text-ink-muted">{row.refundCents > 0 ? `Reembolso ${formatCents(row.refundCents)}` : reservationKindLabels[row.kind]}</span>
                    <span className="font-semibold tabular-nums text-forest-900">{formatCents(row.totalCents)}</span>
                  </div>
                </MobileRecord>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </ReportBody>
  );
}

function FinancialReportView({ period, enabled }: { period: ReportPeriod; enabled: boolean }) {
  const query = useFinancialReportQuery(period, enabled);
  const report = query.data;
  return (
    <ReportBody query={query} isEmpty={Boolean(report && report.rows.length === 0)} emptyTitle="Nenhuma transação no período">
      {report ? (
        <>
          <Totals
            items={[
              { label: "Cobranças", value: formatCents(report.totals.chargesCents) },
              { label: "Estornos", value: formatCents(report.totals.refundsCents), tone: "danger" },
              { label: "Receita líquida", value: formatCents(report.totals.netCents) },
              { label: "Pagamentos recusados", value: formatNumber(report.totals.declinedCount) },
            ]}
          />
          {report.byMonth.length > 0 ? (
            <SectionCard title="Receita líquida por mês" description="Cobranças aprovadas menos estornos">
              <ColumnChart
                data={report.byMonth.map((month) => ({
                  key: month.month,
                  label: monthFormatter.format(new Date(`${month.month}-01T00:00:00Z`)).replace(". de ", "/").replace(".", ""),
                  value: month.netCents,
                  details: [
                    { label: "Cobranças", value: formatCents(month.chargesCents) },
                    { label: "Estornos", value: formatCents(month.refundsCents) },
                  ],
                }))}
                title="Receita líquida por mês no período"
                formatValue={formatCents}
                formatAxis={(value) => compactCurrency.format(value / 100)}
                color="#0a3a2c"
                tickInterval={0}
                height={220}
              />
            </SectionCard>
          ) : null}
          <DataTable className="hidden md:block" columns={financialColumns} rows={report.rows} getRowId={(row) => row.id} caption={`Transações de ${formatDate(report.from)} a ${formatDate(report.to)}`} showCaption />
          <ul className="flex flex-col gap-3 md:hidden" aria-label={`Transações de ${formatDate(report.from)} a ${formatDate(report.to)}`}>
            {report.rows.map((row) => (
              <li key={row.id}>
                <MobileRecord>
                  <div className="flex items-center justify-between gap-2">
                    <span className={row.type === "refund" ? "font-medium text-terracotta-700" : "font-medium text-moss-800"}>{paymentTypeLabels[row.type]}</span>
                    <span className={cn("font-semibold tabular-nums", row.type === "refund" ? "text-terracotta-700" : "text-forest-900")}>
                      {row.type === "refund" ? "−" : ""}
                      {formatCents(row.amountCents)}
                    </span>
                  </div>
                  <p className="font-semibold text-forest-900">{row.listingName}</p>
                  <p className="text-[0.9rem] text-ink-muted">
                    {row.reservationCode} · {paymentMethodLabels[row.method as keyof typeof paymentMethodLabels] ?? row.method} · {formatDateTime(row.processedAt)}
                  </p>
                </MobileRecord>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </ReportBody>
  );
}

export function AdminReportsScreen() {
  const filters = useUrlFilters(FILTER_KEYS);
  const kind: ReportKind = filters.values.relatorio === "financeiro" ? "financial" : "reservations";
  const fallback = defaultPeriod();
  const period: ReportPeriod = { from: filters.values.de || fallback.from, to: filters.values.ate || fallback.to };
  const error = periodError(period);
  const download = useDownloadReportMutation();
  const shortcuts = presets();

  const setPeriod = (next: ReportPeriod) => filters.update({ relatorio: filters.values.relatorio, de: next.from, ate: next.to });

  const onDownload = () => {
    download.mutate(
      { kind, period },
      { onSuccess: (fileName) => toast.success(`Arquivo ${fileName} baixado.`) },
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs value={kind} onValueChange={(value) => filters.update({ relatorio: value === "financial" ? "financeiro" : "", de: filters.values.de, ate: filters.values.ate })}>
          <TabsList aria-label="Tipo de relatório">
            <TabsTrigger value="reservations">Reservas</TabsTrigger>
            <TabsTrigger value="financial">Financeiro</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button variant="secondary" onClick={onDownload} loading={download.isPending} loadingText="Gerando CSV…" disabled={Boolean(error)}>
          <Download aria-hidden="true" />
          Baixar CSV
        </Button>
      </div>
      <FilterBar label="Período do relatório">
        <PeriodFilter from={period.from} to={period.to} onChange={setPeriod} required className="lg:w-[22rem]" />
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1">
          {shortcuts.map((shortcut) => {
            const active = shortcut.period.from === period.from && shortcut.period.to === period.to;
            return (
              <Button key={shortcut.id} variant={active ? "secondary" : "paper"} size="sm" className="h-11" aria-pressed={active} onClick={() => setPeriod(shortcut.period)}>
                {shortcut.label}
              </Button>
            );
          })}
        </div>
      </FilterBar>
      {error ? (
        <p role="alert" className="rounded-field border border-danger-600/40 bg-danger-100 px-4 py-3 font-medium text-danger-700">
          {error}
        </p>
      ) : (
        <p className="-mt-2 text-[0.9rem] text-ink-muted">
          {kind === "reservations" ? "Reservas pela data de uso" : "Transações pela data de processamento"} entre {formatDate(period.from)} e {formatDate(period.to)} · {pluralize(differenceInCalendarDays(parseISO(period.to), parseISO(period.from)) + 1, "dia", "dias")}.
        </p>
      )}
      {kind === "reservations" ? <ReservationReportView period={period} enabled={!error} /> : <FinancialReportView period={period} enabled={!error} />}
    </div>
  );
}
