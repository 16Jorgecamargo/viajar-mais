"use client";

import type { Occupancy, PartnerDashboard, ReservationStatus } from "@viajar/contracts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight, BedDouble, CalendarClock, Plus, Star, Tent } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { usePartnerAccess } from "@/components/partner/use-partner-access";
import { reservationStatusMeta } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatCents, formatNumber, formatRelative, pluralize } from "@/lib/format";
import { usePartnerDashboardQuery } from "../hooks";
import { RevenueChart } from "./revenue-chart";

const statusOrder: ReservationStatus[] = ["confirmed", "pending_payment", "completed", "cancelled"];
const statusBar: Record<ReservationStatus, string> = {
  confirmed: "bg-moss-600",
  pending_payment: "bg-orange-500",
  completed: "bg-petrol-700",
  cancelled: "bg-terracotta-700",
};

function percent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

function OccupancyTile({ title, occupancy, unit, icon }: { title: string; occupancy: Occupancy; unit: string; icon: ReactNode }) {
  const windows = [
    { id: "next", label: "Próximos 30 dias", data: occupancy.next30Days },
    { id: "last", label: "Últimos 30 dias", data: occupancy.last30Days },
  ];
  return (
    <section aria-label={title} className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
      <h2 className="inline-flex items-center gap-2 font-serif text-[1.25rem] font-bold text-forest-900">
        {icon}
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-4">
        {windows.map((window) => (
          <div key={window.id} className="flex flex-col gap-1.5">
            <span className="text-[0.9rem] text-ink-muted">{window.label}</span>
            <span className="font-display text-[2.4rem] leading-none text-forest-900 tabular-nums">{window.data.capacity > 0 ? percent(window.data.rate) : "—"}</span>
            <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-pill bg-cream-300">
              <span className="block h-full rounded-pill bg-moss-600" style={{ width: `${Math.min(window.data.rate * 100, 100)}%` }} />
            </span>
            <span className="text-[0.88rem] text-ink-muted">
              {window.data.capacity > 0 ? `${formatNumber(window.data.reserved)} de ${formatNumber(window.data.capacity)} ${unit}` : "Sem capacidade no período"}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function ReservationsTile({ counts }: { counts: PartnerDashboard["reservations"] }) {
  const total = counts.total;
  return (
    <section aria-label="Reservas por situação" className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-[1.25rem] font-bold text-forest-900">Reservas</h2>
        <Link href="/parceiro/reservas" className="inline-flex items-center gap-1 text-[0.95rem] font-semibold text-terracotta-700 hover:underline">
          Ver todas
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <p className="font-display text-[2.4rem] leading-none text-forest-900 tabular-nums">{formatNumber(total)}</p>
      {total > 0 ? (
        <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-pill">
          {statusOrder
            .filter((status) => counts[status] > 0)
            .map((status) => (
              <span key={status} className={cn("h-full first:rounded-l-pill last:rounded-r-pill", statusBar[status])} style={{ width: `${(counts[status] / total) * 100}%` }} />
            ))}
        </div>
      ) : null}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
        {statusOrder.map((status) => (
          <li key={status}>
            <Link href={`/parceiro/reservas?status=${status}`} className="flex items-center gap-2 rounded-xs text-[0.95rem] text-ink-soft hover:text-forest-900">
              <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", statusBar[status])} />
              <span className="flex-1 truncate">{reservationStatusMeta[status].label}</span>
              <strong className="tabular-nums text-forest-900">{counts[status]}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-3" aria-busy="true" aria-label="Carregando indicadores">
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-48 rounded-sheet" />
      ))}
      <Skeleton className="h-80 rounded-sheet lg:col-span-2" />
      <Skeleton className="h-80 rounded-sheet" />
    </div>
  );
}

function Upcoming({ data }: { data: PartnerDashboard["upcoming"] }) {
  if (data.length === 0) {
    return <EmptyState compact title="Agenda livre" description="Nenhuma entrada ou sessão com reserva nos próximos sete dias." />;
  }
  return (
    <ol className="flex flex-col divide-y divide-dashed divide-cream-500">
      {data.map((item) => {
        const date = parseISO(item.startsAt);
        const Icon = item.kind === "lodging" ? BedDouble : Tent;
        return (
          <li key={item.reservationId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span className="flex w-14 shrink-0 flex-col items-center rounded-field border border-cream-500 bg-cream-50 py-1.5">
              <span className="text-[0.75rem] font-semibold uppercase text-terracotta-700">{format(date, "EEE", { locale: ptBR })}</span>
              <span className="font-serif text-xl font-bold leading-none text-forest-900">{format(date, "dd")}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="inline-flex max-w-full items-center gap-1.5 truncate font-semibold text-forest-900">
                <Icon aria-hidden="true" className="size-4 shrink-0 text-moss-700" />
                <span className="truncate">{item.listingName}</span>
              </p>
              <p className="truncate text-[0.92rem] text-ink-muted">
                {item.guestName} · {pluralize(item.guests, item.kind === "lodging" ? "hóspede" : "participante", item.kind === "lodging" ? "hóspedes" : "participantes")} · {item.kind === "lodging" ? "entrada" : format(date, "HH:mm")}
              </p>
            </div>
            <span className="hidden text-[0.88rem] tabular-nums text-ink-muted sm:block">{item.code}</span>
          </li>
        );
      })}
    </ol>
  );
}

function RecentReviews({ data }: { data: PartnerDashboard["recentReviews"] }) {
  if (data.length === 0) {
    return <EmptyState compact title="Sem avaliações ainda" description="As avaliações chegam depois que as reservas são concluídas." />;
  }
  return (
    <ul className="grid gap-3 md:grid-cols-3">
      {data.slice(0, 3).map((review) => (
        <li key={review.id} className="flex flex-col gap-1 rounded-field border border-cream-500 bg-cream-50 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <RatingStars value={review.rating} showValue={false} />
            <span className="text-[0.85rem] text-ink-muted">{formatRelative(review.createdAt)}</span>
          </div>
          <p className="font-semibold text-forest-900">{review.title || review.listingName}</p>
          <p className="line-clamp-2 text-[0.95rem] text-ink-soft">{review.comment}</p>
          <p className="text-[0.88rem] text-ink-muted">
            {review.authorFirstName} · {review.listingName}
            {review.partnerReply ? " · respondida" : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function DashboardScreen() {
  const access = usePartnerAccess();
  const query = usePartnerDashboardQuery();
  const firstName = access.user?.name.split(" ")[0] ?? "";

  const header = (dashboard?: PartnerDashboard) => (
    <IllustratedHeader
      variant="partner"
      title={firstName ? `Bom trabalho por aqui, ${firstName}` : "Visão geral"}
      description={
        dashboard
          ? `${dashboard.partner.tradeName}: ocupação, reservas e faturamento simulado em um só lugar.`
          : "Ocupação, reservas e faturamento simulado em um só lugar."
      }
      actions={
        <>
          {access.lodging ? (
            <Link href="/parceiro/hospedagens/novo" className={buttonVariants({ variant: "primary" })}>
              <Plus aria-hidden="true" />
              Nova hospedagem
            </Link>
          ) : null}
          {access.experience ? (
            <Link href="/parceiro/experiencias/novo" className={buttonVariants({ variant: access.lodging ? "paper" : "primary" })}>
              <Plus aria-hidden="true" />
              Nova experiência
            </Link>
          ) : null}
        </>
      }
    />
  );

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-6">
        {header()}
        <DashboardSkeleton />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="flex flex-col gap-6">
        {header()}
        <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      </div>
    );
  }
  const dashboard = query.data;
  const listingsTotal = dashboard.listings.accommodations + dashboard.listings.experiences;
  const hasRevenue = dashboard.revenue.byMonth.some((month) => month.chargesCents > 0 || month.refundsCents > 0);

  return (
    <div className="flex flex-col gap-6">
      {header(dashboard)}
      {listingsTotal === 0 ? (
        <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
          <EmptyState
            art="araucaria"
            title="Seu primeiro anúncio começa aqui"
            description="Cadastre um anúncio, envie para análise e acompanhe ocupação, reservas e avaliações nesta página."
            action={
              <>
                {access.lodging ? (
                  <Link href="/parceiro/hospedagens/novo" className={buttonVariants({ variant: "primary" })}>
                    Cadastrar hospedagem
                  </Link>
                ) : null}
                {access.experience ? (
                  <Link href="/parceiro/experiencias/novo" className={buttonVariants({ variant: access.lodging ? "paper" : "primary" })}>
                    Cadastrar experiência
                  </Link>
                ) : null}
              </>
            }
          />
        </div>
      ) : null}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {access.lodging ? <OccupancyTile title="Ocupação das hospedagens" occupancy={dashboard.lodgingOccupancy} unit="diárias" icon={<BedDouble aria-hidden="true" className="size-5 text-moss-700" />} /> : null}
        {access.experience ? <OccupancyTile title="Ocupação das sessões" occupancy={dashboard.sessionOccupancy} unit="vagas" icon={<Tent aria-hidden="true" className="size-5 text-moss-700" />} /> : null}
        <ReservationsTile counts={dashboard.reservations} />
        <section aria-label="Nota média" className="paper-light flex flex-col gap-3 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
          <h2 className="inline-flex items-center gap-2 font-serif text-[1.25rem] font-bold text-forest-900">
            <Star aria-hidden="true" className="size-5 fill-orange-500 text-orange-500" />
            Nota média
          </h2>
          <p className="font-display text-[2.4rem] leading-none text-forest-900 tabular-nums">{dashboard.rating.count > 0 ? dashboard.rating.average.toFixed(1).replace(".", ",") : "—"}</p>
          <p className="text-[0.92rem] text-ink-muted">{dashboard.rating.count > 0 ? pluralize(dashboard.rating.count, "avaliação publicada", "avaliações publicadas") : "Nenhuma avaliação ainda"}</p>
          <ul className="mt-auto flex flex-col gap-1 border-t border-dashed border-cream-500 pt-3 text-[0.93rem] text-ink-soft">
            {access.lodging ? (
              <li>
                <Link href="/parceiro/hospedagens" className="hover:text-forest-900">
                  {pluralize(dashboard.listings.publishedAccommodations, "hospedagem publicada", "hospedagens publicadas")} de {dashboard.listings.accommodations}
                </Link>
              </li>
            ) : null}
            {access.experience ? (
              <li>
                <Link href="/parceiro/experiencias" className="hover:text-forest-900">
                  {pluralize(dashboard.listings.publishedExperiences, "experiência publicada", "experiências publicadas")} de {dashboard.listings.experiences}
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          id="faturamento"
          title="Faturamento simulado"
          description={`Últimos seis meses: ${formatCents(dashboard.revenue.last6MonthsNetCents)} líquidos, já descontados os reembolsos.`}
          action={{ href: "/parceiro/relatorios", label: "Relatórios" }}
        >
          {hasRevenue ? <RevenueChart data={dashboard.revenue.byMonth} /> : <EmptyState compact title="Nenhum pagamento no período" description="Os valores aparecem aqui assim que os hóspedes pagarem as reservas." />}
        </Panel>
        <Panel id="agenda" title="Próximos sete dias" description="Entradas e sessões com reserva." action={{ href: "/parceiro/reservas?status=confirmed", label: "Reservas" }}>
          <Upcoming data={dashboard.upcoming} />
        </Panel>
      </div>
      <Panel id="avaliacoes-recentes" title="Avaliações recentes" action={{ href: "/parceiro/avaliacoes", label: "Responder" }}>
        <RecentReviews data={dashboard.recentReviews} />
      </Panel>
      <p className="inline-flex items-center gap-1.5 text-[0.88rem] text-ink-muted">
        <CalendarClock aria-hidden="true" className="size-3.5" />
        Valores de demonstração: nenhum pagamento real é processado.
      </p>
    </div>
  );
}
