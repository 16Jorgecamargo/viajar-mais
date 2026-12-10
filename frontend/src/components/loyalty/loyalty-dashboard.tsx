"use client";

import { loyaltyTransactionTypes, type LoyaltyTransactionType, type LoyaltyTransactionView } from "@viajar/contracts";
import { ArrowDownRight, ArrowUpRight, Hourglass, RotateCcw, Ticket } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Panel } from "@/components/ui/panel";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLoyaltyAccountQuery, useLoyaltyTransactionsQuery, useMyCouponsQuery } from "@/features/loyalty/hooks";
import { cn } from "@/lib/cn";
import { formatDate, formatNumber, pluralize } from "@/lib/format";
import { pickParam, readPageParam, useQueryState } from "@/lib/use-query-state";
import { BenefitsSection, CopyCodeButton } from "./benefits-section";
import { discountLabel, tierMeta } from "./tier-meta";
import { TierProgress } from "./tier-progress";

const PAGE_SIZE = 10;
const ALL = "todos";

const transactionMeta: Record<LoyaltyTransactionType, { label: string; filterLabel: string; icon: typeof ArrowUpRight; tone: string }> = {
  earn: { label: "Ganhou", filterLabel: "Ganhos", icon: ArrowUpRight, tone: "text-moss-700 bg-moss-100" },
  redeem: { label: "Resgatou", filterLabel: "Resgates", icon: ArrowDownRight, tone: "text-terracotta-700 bg-orange-100" },
  reverse: { label: "Estornou", filterLabel: "Estornos", icon: RotateCcw, tone: "text-petrol-700 bg-petrol-100" },
  expire: { label: "Venceu", filterLabel: "Vencidos", icon: Hourglass, tone: "text-ink-soft bg-cream-200" },
};

function AccountSummary() {
  const account = useLoyaltyAccountQuery();
  if (account.isPending) {
    return (
      <div className="paper-light flex flex-col gap-5 rounded-sheet border border-cream-500/80 p-6 shadow-[var(--shadow-paper)]" aria-hidden="true">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }
  if (account.isError) return <QueryError error={account.error} onRetry={() => void account.refetch()} retrying={account.isFetching} />;
  const data = account.data;
  const meta = tierMeta[data.tier];
  return (
    <section aria-labelledby="loyalty-summary-title" className="paper-light grid gap-6 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-7 lg:grid-cols-[minmax(0,18rem)_1fr] lg:items-center">
      <div className="flex flex-col gap-2">
        <h2 id="loyalty-summary-title" className="text-[0.95rem] font-semibold uppercase tracking-wide text-ink-muted">
          Seu saldo
        </h2>
        <p className="flex items-baseline gap-2">
          <span className="font-serif text-[3rem] font-bold italic leading-none tabular-nums text-forest-900">{formatNumber(data.balance)}</span>
          <span className="text-lg font-semibold text-ink-soft">pontos</span>
        </p>
        <p className="text-[0.98rem] text-ink-soft">
          Nível <strong className="font-semibold text-terracotta-700">{meta.label}</strong>. {meta.tagline}
        </p>
        <p className="text-[0.9rem] text-ink-muted">{formatNumber(data.lifetimePoints)} pontos acumulados desde o começo.</p>
        {data.pointsExpireAt ? (
          <p className="flex items-start gap-1.5 text-[0.9rem] text-ink-muted">
            <Hourglass aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-terracotta-700" />
            <span>
              O saldo vence em <strong className="font-semibold text-ink-soft">{formatDate(data.pointsExpireAt)}</strong> se não houver reserva concluída ou resgate até lá.
            </span>
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-4">
        <TierProgress account={data} />
        <p className="rounded-field bg-cream-200/70 px-4 py-3 text-[0.95rem] text-ink-soft">
          {data.nextTier && data.pointsToNextTier !== null
            ? `Faltam ${formatNumber(data.pointsToNextTier)} pontos acumulados para chegar a ${tierMeta[data.nextTier].label}. Você ganha pontos a cada reserva concluída.`
            : "Você chegou ao nível mais alto. Continue viajando para juntar pontos e trocar por benefícios."}
        </p>
      </div>
    </section>
  );
}

function CouponsSection() {
  const coupons = useMyCouponsQuery();
  let content;
  if (coupons.isPending) {
    content = (
      <div className="flex flex-col gap-2" aria-hidden="true">
        <Skeleton className="h-20 w-full rounded-card" />
        <Skeleton className="h-20 w-full rounded-card" />
      </div>
    );
  } else if (coupons.isError) {
    content = <QueryError compact error={coupons.error} onRetry={() => void coupons.refetch()} retrying={coupons.isFetching} />;
  } else if (coupons.data.length === 0) {
    content = <EmptyState compact art="compass" title="Nenhum cupom ainda" description="Ao trocar pontos por um benefício, o cupom aparece aqui pronto para usar." />;
  } else {
    content = (
      <ul className="flex flex-col gap-2.5">
        {coupons.data.map((coupon) => {
          const used = coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses;
          const expired = Boolean(coupon.validUntil && new Date(coupon.validUntil).getTime() < coupons.dataUpdatedAt);
          const usable = coupon.active && !used && !expired;
          return (
            <li
              key={coupon.id}
              className={cn(
                "flex flex-col gap-3 rounded-card border border-dashed bg-cream-50 p-4",
                usable ? "border-terracotta-600/55" : "border-cream-500 opacity-75",
              )}
            >
              <div className="flex items-start gap-3">
                <Ticket aria-hidden="true" className={cn("mt-1 size-5 shrink-0", usable ? "text-terracotta-700" : "text-ink-muted")} />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="break-all font-mono text-[1.1rem] font-bold tracking-wide text-forest-900">{coupon.code}</span>
                  <span className="text-[0.92rem] text-ink-soft">{discountLabel(coupon.discountType, coupon.discountValue)} · {coupon.description}</span>
                  <span className="text-[0.85rem] text-ink-muted">
                    {coupon.validUntil ? `Válido até ${formatDate(coupon.validUntil)}` : "Sem data de validade"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-dashed border-cream-500 pt-3">
                {usable ? <CopyCodeButton code={coupon.code} /> : <Badge tone={used ? "neutral" : "danger"}>{used ? "Usado" : expired ? "Expirado" : "Inativo"}</Badge>}
              </div>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <Panel id="coupons" title="Seus cupons" description="Copie o código e cole no campo de cupom ao reservar.">
      {content}
    </Panel>
  );
}

function TransactionRow({ transaction }: { transaction: LoyaltyTransactionView }) {
  const meta = transactionMeta[transaction.type];
  const Icon = meta.icon;
  const negative = transaction.type !== "earn";
  return (
    <li className="flex items-start gap-3 py-3">
      <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-[0.85rem]", meta.tone)} aria-hidden="true">
        <Icon className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium text-forest-900">{transaction.description}</span>
        <span className="flex flex-wrap gap-x-2 text-[0.88rem] text-ink-muted">
          <span>{formatDate(transaction.createdAt, "d 'de' MMM 'de' yyyy")}</span>
          {transaction.reservationCode ? (
            <Link href={`/conta/reservas/${transaction.reservationCode}`} className="font-semibold text-petrol-700 underline underline-offset-2">
              {transaction.reservationCode}
            </Link>
          ) : null}
          {transaction.couponCode ? <span className="font-mono">{transaction.couponCode}</span> : null}
        </span>
      </div>
      <span className={cn("shrink-0 font-semibold tabular-nums", negative ? "text-terracotta-700" : "text-moss-700")}>
        <span className="sr-only">{meta.label} </span>
        {negative ? "−" : "+"} {formatNumber(Math.abs(transaction.points))}
      </span>
    </li>
  );
}

function TransactionsSection() {
  const { searchParams, setParams } = useQueryState();
  const type = pickParam<LoyaltyTransactionType>(searchParams.get("tipo"), loyaltyTransactionTypes);
  const page = readPageParam(searchParams.get("pagina"));
  const query = useLoyaltyTransactionsQuery({ type, page, pageSize: PAGE_SIZE });
  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;

  let content;
  if (query.isPending) {
    content = (
      <div className="flex flex-col gap-3 py-2" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-[0.85rem]" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </div>
    );
  } else if (query.isError) {
    content = <QueryError compact error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (rows.length === 0 && (type || page > 1)) {
    content = (
      <EmptyState
        compact
        art="compass"
        title="Nada encontrado com esse filtro"
        action={
          <Button variant="paper" onClick={() => setParams({ tipo: null, pagina: null })}>
            Ver todo o extrato
          </Button>
        }
      />
    );
  } else if (rows.length === 0) {
    content = (
      <EmptyState
        compact
        art="araucaria"
        title="Seu extrato começa na primeira viagem"
        description="Cada reserva concluída rende pontos. Eles aparecem aqui assim que a estadia ou o passeio terminar."
        action={
          <Link href="/explorar" className={buttonVariants({ variant: "primary" })}>
            Planejar uma viagem
          </Link>
        }
      />
    );
  } else {
    content = <ul className={cn("divide-y divide-dashed divide-cream-500", query.isFetching && "opacity-70")}>{rows.map((row) => <TransactionRow key={row.id} transaction={row} />)}</ul>;
  }

  return (
    <Panel
      id="statement"
      title="Extrato de pontos"
      description={meta ? pluralize(meta.total, "movimentação", "movimentações") : undefined}
    >
      <div className="flex flex-col gap-3">
        <Tabs value={type ?? ALL} onValueChange={(value) => setParams({ tipo: value === ALL ? null : value, pagina: null })}>
          <TabsList aria-label="Filtrar extrato">
            <TabsTrigger value={ALL}>Tudo</TabsTrigger>
            {loyaltyTransactionTypes.map((value) => (
              <TabsTrigger key={value} value={value}>
                {transactionMeta[value].filterLabel}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {content}
        {meta && meta.totalPages > 1 ? <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(target) => setParams({ pagina: target })} label="Páginas do extrato" /> : null}
      </div>
    </Panel>
  );
}

export function LoyaltyDashboard() {
  return (
    <div className="flex flex-col gap-6">
      <AccountSummary />
      <BenefitsSection />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-start">
        <CouponsSection />
        <TransactionsSection />
      </div>
    </div>
  );
}
