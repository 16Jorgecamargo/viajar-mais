"use client";

import type { ReservationReportRow } from "@viajar/contracts";
import { startOfMonth, subMonths } from "date-fns";
import { Download } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ReservationStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { formatCents, formatDate, formatNumber, toIsoDate } from "@/lib/format";
import { useDownloadReportMutation, usePartnerReportQuery } from "../hooks";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 366;

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-card border border-cream-500/80 bg-cream-50 p-4 shadow-[var(--shadow-paper)]">
      <span className="text-[0.9rem] text-ink-muted">{label}</span>
      <span className="font-display text-[1.9rem] leading-none tabular-nums text-forest-900">{value}</span>
      {hint ? <span className="text-[0.85rem] text-ink-muted">{hint}</span> : null}
    </div>
  );
}

export function ReportsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [defaults] = useState(() => ({ from: toIsoDate(startOfMonth(subMonths(new Date(), 5))), to: toIsoDate(new Date()) }));
  const fromParam = searchParams.get("de");
  const toParam = searchParams.get("ate");
  const from = fromParam && datePattern.test(fromParam) ? fromParam : defaults.from;
  const to = toParam && datePattern.test(toParam) ? toParam : defaults.to;
  const span = daysBetween(from, to);
  const rangeError = span < 0 ? "O fim do período precisa ser depois do início." : span + 1 > MAX_DAYS ? `O período pode ter no máximo ${MAX_DAYS} dias.` : null;
  const query = usePartnerReportQuery({ from, to }, !rangeError);
  const download = useDownloadReportMutation();

  const setRange = (patch: { de?: string; ate?: string }) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const onDownload = () =>
    download.mutate(
      { from, to },
      {
        onSuccess: (blob) => {
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = `viajar-relatorio-${from}-a-${to}.csv`;
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          URL.revokeObjectURL(url);
          toast.success("Relatório baixado.");
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  const columns: DataTableColumn<ReservationReportRow>[] = [
    {
      id: "code",
      header: "Reserva",
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-semibold tabular-nums text-forest-900">{row.code}</span>
          <span className="text-[0.88rem] text-ink-muted">{formatDate(row.createdAt)}</span>
        </div>
      ),
    },
    { id: "listing", header: "Anúncio", cell: (row) => <span className="line-clamp-1 max-w-56 text-ink-soft">{row.listingName}</span> },
    { id: "guest", header: "Hóspede", cell: (row) => <span className="text-ink-soft">{row.guestName}</span> },
    {
      id: "date",
      header: "Data do serviço",
      cell: (row) => <span className="whitespace-nowrap text-ink-soft">{row.serviceDate ? `${formatDate(row.serviceDate)}${row.checkOut ? ` a ${formatDate(row.checkOut)}` : ""}` : "—"}</span>,
    },
    { id: "guests", header: "Pessoas", align: "center", cell: (row) => <span className="tabular-nums">{row.guests}</span> },
    { id: "status", header: "Situação", cell: (row) => <ReservationStatusBadge status={row.status} /> },
    {
      id: "total",
      header: "Valor",
      align: "end",
      cell: (row) => (
        <div className="flex flex-col items-end">
          <span className="font-semibold tabular-nums text-forest-900">{formatCents(row.totalCents)}</span>
          {row.refundCents > 0 ? <span className="text-[0.85rem] tabular-nums text-terracotta-700">−{formatCents(row.refundCents)} reembolso</span> : null}
        </div>
      ),
    },
  ];

  let body;
  if (rangeError) {
    body = null;
  } else if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (query.isPending) {
    body = (
      <div className="flex flex-col gap-4" aria-busy="true">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-24 rounded-card" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-card" />
      </div>
    );
  } else if (query.data) {
    const report = query.data;
    body = (
      <div className="flex flex-col gap-4" aria-busy={query.isFetching || undefined}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Reservas no período" value={formatNumber(report.totals.count.total)} hint={`${report.totals.count.completed} concluídas · ${report.totals.count.cancelled} canceladas`} />
          <Stat label="Valor bruto reservado" value={formatCents(report.totals.grossCents)} />
          <Stat label="Pagamentos recebidos" value={formatCents(report.totals.chargesCents)} hint={`Reembolsos: ${formatCents(report.totals.refundsCents)}`} />
          <Stat label="Faturamento líquido" value={formatCents(report.totals.netCents)} hint="Simulado, sem pagamentos reais" />
        </div>
        {report.rows.length === 0 ? (
          <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
            <EmptyState
              art="compass"
              title="Nenhuma reserva neste período"
              description="Amplie o período para incluir mais meses."
              action={
                <Button variant="paper" onClick={() => setRange({ de: undefined, ate: undefined })}>
                  Voltar aos últimos seis meses
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <DataTable columns={columns} rows={report.rows} getRowId={(row) => row.id} caption="Reservas do período" className="hidden md:block" />
            <ul className="flex flex-col gap-3 md:hidden">
              {report.rows.map((row) => (
                <li key={row.id} className="flex flex-col gap-1.5 rounded-card border border-cream-500/80 bg-cream-50 p-4 shadow-[var(--shadow-paper)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold tabular-nums text-forest-900">{row.code}</span>
                    <ReservationStatusBadge status={row.status} />
                  </div>
                  <p className="truncate text-ink-soft">{row.listingName}</p>
                  <p className="text-[0.92rem] text-ink-muted">
                    {row.guestName} · {row.serviceDate ? formatDate(row.serviceDate) : "sem data"}
                  </p>
                  <p className="font-semibold tabular-nums text-forest-900">{formatCents(row.totalCents)}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-4 shadow-[var(--shadow-paper)] sm:flex-row sm:items-end sm:p-5" aria-label="Período do relatório" onSubmit={(event) => event.preventDefault()}>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="report-from">De</Label>
          <Input id="report-from" type="date" value={from} max={to} onChange={(event) => setRange({ de: event.target.value })} aria-invalid={rangeError ? true : undefined} aria-describedby={rangeError ? "report-range-error" : undefined} />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="report-to">Até</Label>
          <Input id="report-to" type="date" value={to} min={from} onChange={(event) => setRange({ ate: event.target.value })} aria-invalid={rangeError ? true : undefined} aria-describedby={rangeError ? "report-range-error" : undefined} />
        </div>
        <Button variant="secondary" onClick={onDownload} loading={download.isPending} loadingText="Gerando CSV…" disabled={Boolean(rangeError)}>
          <Download aria-hidden="true" />
          Baixar CSV
        </Button>
      </form>
      {rangeError ? (
        <p id="report-range-error" role="alert" className="rounded-field border border-danger-600/40 bg-danger-100 px-4 py-3 font-medium text-danger-700">
          {rangeError}
        </p>
      ) : null}
      {body}
    </div>
  );
}
