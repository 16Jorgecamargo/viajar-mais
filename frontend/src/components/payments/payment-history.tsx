"use client";

import { paymentStatuses, paymentTypes, type PaymentStatus, type PaymentTransactionView, type PaymentType } from "@viajar/contracts";
import { ArrowDownLeft, ArrowUpRight, CreditCard, Landmark, QrCode } from "lucide-react";
import Link from "next/link";
import { Badge, paymentStatusMeta } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { usePaymentsQuery } from "@/features/payments/hooks";
import { maskedCard } from "@/features/payments/card-format";
import { paymentMethodLabel, paymentTypeLabel } from "@/features/reservations/format";
import { cn } from "@/lib/cn";
import { formatCents, formatDateTime, pluralize } from "@/lib/format";
import { pickParam, readPageParam, useQueryState } from "@/lib/use-query-state";

const PAGE_SIZE = 10;
const ALL = "todos";

const methodIcon = { demo_card: CreditCard, demo_pix: QrCode, demo_boleto: Landmark } as const;

function SignedAmount({ payment }: { payment: PaymentTransactionView }) {
  const refund = payment.type === "refund";
  const declined = payment.status === "declined";
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold tabular-nums", declined ? "text-ink-muted line-through decoration-1" : refund ? "text-moss-700" : "text-forest-900")}>
      {refund ? <ArrowDownLeft aria-hidden="true" className="size-4" /> : <ArrowUpRight aria-hidden="true" className="size-4" />}
      {refund ? "+ " : ""}
      {formatCents(payment.amountCents)}
    </span>
  );
}

function MethodCell({ payment }: { payment: PaymentTransactionView }) {
  const Icon = methodIcon[payment.method];
  return (
    <span className="inline-flex items-center gap-2 text-ink-soft">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
      <span>
        {paymentMethodLabel[payment.method]}
        {payment.cardLastDigits ? <span className="text-ink-muted"> · {maskedCard(payment.cardLastDigits, payment.cardBrand)}</span> : null}
      </span>
    </span>
  );
}

function ReservationLink({ code }: { code: string }) {
  return (
    <Link href={`/conta/reservas/${code}`} className="font-semibold text-petrol-700 underline decoration-petrol-700/35 decoration-2 underline-offset-4 hover:decoration-petrol-700">
      {code}
    </Link>
  );
}

const columns: DataTableColumn<PaymentTransactionView>[] = [
  { id: "date", header: "Data", cell: (row) => <span className="whitespace-nowrap text-ink-soft">{formatDateTime(row.processedAt)}</span> },
  { id: "reservation", header: "Reserva", cell: (row) => <ReservationLink code={row.reservationCode} /> },
  { id: "type", header: "Tipo", cell: (row) => paymentTypeLabel[row.type] },
  {
    id: "method",
    header: "Forma",
    cell: (row) => (
      <div className="flex flex-col gap-0.5">
        <MethodCell payment={row} />
        {row.failureReason ? <span className="text-[0.88rem] text-danger-700">{row.failureReason}</span> : null}
      </div>
    ),
  },
  {
    id: "status",
    header: "Situação",
    cell: (row) => <Badge tone={paymentStatusMeta[row.status].tone}>{paymentStatusMeta[row.status].label}</Badge>,
  },
  { id: "amount", header: "Valor", align: "end", cell: (row) => <SignedAmount payment={row} /> },
];

function PaymentCard({ payment }: { payment: PaymentTransactionView }) {
  return (
    <li className="flex flex-col gap-3 rounded-card border border-cream-500/80 bg-cream-50 p-4 shadow-[var(--shadow-paper)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-[0.88rem] text-ink-muted">{formatDateTime(payment.processedAt)}</span>
          <span className="font-semibold text-forest-900">
            {paymentTypeLabel[payment.type]} · <ReservationLink code={payment.reservationCode} />
          </span>
        </div>
        <SignedAmount payment={payment} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-cream-500 pt-3 text-[0.95rem]">
        <MethodCell payment={payment} />
        <Badge tone={paymentStatusMeta[payment.status].tone}>{paymentStatusMeta[payment.status].label}</Badge>
      </div>
      {payment.failureReason ? <p className="text-[0.9rem] text-danger-700">{payment.failureReason}</p> : null}
      <p className="text-[0.82rem] text-ink-muted">Referência {payment.reference}</p>
    </li>
  );
}

function HistorySkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-16 w-full rounded-card" />
      ))}
    </div>
  );
}

export function PaymentHistory() {
  const { searchParams, setParams } = useQueryState();
  const type = pickParam<PaymentType>(searchParams.get("tipo"), paymentTypes);
  const status = pickParam<PaymentStatus>(searchParams.get("situacao"), paymentStatuses);
  const page = readPageParam(searchParams.get("pagina"));
  const query = usePaymentsQuery({ type, status, page, pageSize: PAGE_SIZE });
  const filtered = Boolean(type || status);
  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;

  let content;
  if (query.isPending) content = <HistorySkeleton />;
  else if (query.isError) content = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  else if (rows.length === 0 && filtered) {
    content = (
      <EmptyState
        compact
        art="compass"
        title="Nenhuma movimentação com esses filtros"
        description="Tente outra combinação ou veja o histórico completo."
        action={
          <Button variant="paper" onClick={() => setParams({ tipo: null, situacao: null, pagina: null })}>
            Limpar filtros
          </Button>
        }
      />
    );
  } else if (rows.length === 0 && page > 1) {
    content = (
      <EmptyState
        compact
        title="Esta página ficou vazia"
        action={
          <Button variant="paper" onClick={() => setParams({ pagina: null })}>
            Voltar para a primeira página
          </Button>
        }
      />
    );
  } else if (rows.length === 0) {
    content = (
      <EmptyState
        art="train"
        title="Nenhum pagamento por aqui"
        description="Quando você pagar uma reserva, a cobrança, o comprovante e eventuais estornos aparecem nesta página."
        action={
          <Link href="/explorar" className={buttonVariants({ variant: "primary" })}>
            Explorar o Paraná
          </Link>
        }
      />
    );
  } else {
    content = (
      <>
        <DataTable className={cn("hidden md:block", query.isFetching && "opacity-70")} columns={columns} rows={rows} getRowId={(row) => row.id} caption="Histórico de pagamentos" />
        <ul className={cn("flex flex-col gap-3 md:hidden", query.isFetching && "opacity-70")}>
          {rows.map((payment) => (
            <PaymentCard key={payment.id} payment={payment} />
          ))}
        </ul>
      </>
    );
  }

  return (
    <section aria-labelledby="payments-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="payments-title" className="font-serif text-[1.4rem] font-bold text-forest-900">
            Movimentações
          </h2>
          {meta ? (
            <p className="text-[0.95rem] text-ink-muted" aria-live="polite">
              {pluralize(meta.total, "movimentação", "movimentações")}
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select value={type ?? ALL} onValueChange={(value) => setParams({ tipo: value === ALL ? null : value, pagina: null })}>
            <SelectTrigger aria-label="Filtrar por tipo" className="h-11 sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos os tipos</SelectItem>
              {paymentTypes.map((value) => (
                <SelectItem key={value} value={value}>
                  {value === "charge" ? "Cobranças" : "Estornos"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status ?? ALL} onValueChange={(value) => setParams({ situacao: value === ALL ? null : value, pagina: null })}>
            <SelectTrigger aria-label="Filtrar por situação" className="h-11 sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas as situações</SelectItem>
              {paymentStatuses.map((value) => (
                <SelectItem key={value} value={value}>
                  {paymentStatusMeta[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {content}
      {meta && meta.totalPages > 1 ? <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(target) => setParams({ pagina: target })} label="Páginas de pagamentos" /> : null}
    </section>
  );
}
