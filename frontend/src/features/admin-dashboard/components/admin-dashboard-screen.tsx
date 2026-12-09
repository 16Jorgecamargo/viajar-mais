"use client";

import type { AdminDashboard, OccupancyWindow, ReservationStatus } from "@viajar/contracts";
import { BedDouble, CalendarCheck, CircleDollarSign, Handshake, MountainSnow, Star, Ticket, Users } from "lucide-react";
import { ColumnChart, type ChartPoint } from "@/components/admin/charts";
import { SectionCard } from "@/components/admin/section-card";
import { StatCard } from "@/components/admin/stat-card";
import { Badge, reservationStatusMeta } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatCents, formatDate, formatDateTime, formatNumber, pluralize } from "@/lib/format";
import { useAdminDashboardQuery } from "../hooks";

const percentFormatter = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const compactCurrency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" });

const statusOrder: ReservationStatus[] = ["confirmed", "completed", "pending_payment", "cancelled"];
const statusBarColor: Record<ReservationStatus, string> = {
  confirmed: "bg-moss-600",
  completed: "bg-petrol-700",
  pending_payment: "bg-orange-500",
  cancelled: "bg-danger-600",
};

function monthLabel(month: string): string {
  return monthFormatter.format(new Date(`${month}-01T00:00:00Z`)).replace(". de ", "/").replace(".", "");
}

function OccupancyDetail({ window }: { window: OccupancyWindow }) {
  if (window.capacity === 0) return <span>Sem capacidade cadastrada no período</span>;
  return (
    <span>
      {formatNumber(window.reserved)} de {formatNumber(window.capacity)} vagas · {formatDate(window.from, "dd/MM")} a {formatDate(window.to, "dd/MM")}
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Carregando indicadores">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="flex flex-col gap-3 rounded-card border border-cream-500/70 bg-cream-50 p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-3.5 w-40" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-card lg:col-span-2" />
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  );
}

function ReservationBreakdown({ data }: { data: AdminDashboard["reservations"] }) {
  return (
    <ul className="flex flex-col gap-3.5">
      {statusOrder.map((status) => {
        const count = data[status];
        const share = data.total > 0 ? count / data.total : 0;
        return (
          <li key={status} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[0.95rem] text-ink-soft">
                <span aria-hidden="true" className={cn("size-2.5 rounded-full", statusBarColor[status])} />
                {reservationStatusMeta[status].label}
              </span>
              <span className="font-semibold tabular-nums text-forest-900">
                {formatNumber(count)} <span className="font-normal text-ink-muted">· {percentFormatter.format(share)}</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-cream-300" aria-hidden="true">
              <div className={cn("h-full rounded-full", statusBarColor[status])} style={{ width: `${Math.max(share * 100, count > 0 ? 2 : 0)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function TopExperiences({ items }: { items: AdminDashboard["topExperiences"] }) {
  if (items.length === 0) {
    return <EmptyState compact title="Sem reservas de experiências" description="O ranking aparece assim que houver experiências reservadas." />;
  }
  const max = Math.max(...items.map((item) => item.bookings), 1);
  return (
    <ol className="flex flex-col divide-y divide-cream-300">
      {items.slice(0, 5).map((item, index) => (
        <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <span className="grid size-8 shrink-0 place-items-center rounded-[0.6rem_0.6rem_0.6rem_0.2rem] bg-forest-900 font-serif text-[0.95rem] font-bold text-cream-200">{index + 1}</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="truncate font-semibold text-forest-900">{item.name}</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-cream-300" aria-hidden="true">
              <div className="h-full rounded-full bg-moss-600" style={{ width: `${(item.bookings / max) * 100}%` }} />
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end">
            <span className="text-[0.95rem] font-semibold tabular-nums text-forest-900">{pluralize(item.bookings, "reserva", "reservas")}</span>
            <span className="text-[0.88rem] tabular-nums text-ink-muted">{formatCents(item.revenueCents)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function AdminDashboardScreen() {
  const query = useAdminDashboardQuery();

  if (query.isPending) return <DashboardSkeleton />;
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;

  const data = query.data;
  const revenuePoints: ChartPoint[] = data.revenue.byMonth.map((month) => ({
    key: month.month,
    label: monthLabel(month.month),
    value: month.netCents,
    details: [
      { label: "Cobranças", value: formatCents(month.chargesCents) },
      { label: "Estornos", value: formatCents(month.refundsCents) },
    ],
  }));
  const dailyPoints: ChartPoint[] = data.reservationsPerDay.map((day) => ({ key: day.date, label: formatDate(day.date, "dd/MM"), value: day.count }));
  const dailyTotal = data.reservationsPerDay.reduce((sum, day) => sum + day.count, 0);
  const sixMonthNet = data.revenue.byMonth.reduce((sum, month) => sum + month.netCents, 0);

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[0.92rem] text-ink-muted">Dados de {formatDateTime(data.generatedAt)}. Valores financeiros são simulados.</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          emphasis
          label="Receita simulada líquida"
          value={formatCents(data.revenue.totalNetCents)}
          icon={CircleDollarSign}
          detail={`${formatCents(data.revenue.totalChargesCents)} em cobranças · ${formatCents(data.revenue.totalRefundsCents)} em estornos`}
        />
        <StatCard
          label="Reservas"
          value={formatNumber(data.reservations.total)}
          icon={Ticket}
          detail={`${formatNumber(data.reservations.confirmed)} confirmadas · ${formatNumber(data.reservations.completed)} concluídas · ${formatNumber(data.reservations.cancelled)} canceladas`}
          href={{ href: "/admin/reservas", label: "Ver reservas" }}
        />
        <StatCard
          label="Usuários"
          value={formatNumber(data.users.total)}
          icon={Users}
          detail={`${formatNumber(data.users.active)} ativos · ${formatNumber(data.users.suspended)} suspensos`}
          href={{ href: "/admin/usuarios", label: "Gerenciar usuários" }}
        />
        <StatCard
          label="Parceiros aprovados"
          value={formatNumber(data.partners.approved)}
          icon={Handshake}
          detail={
            data.partners.pending > 0 ? (
              <Badge tone="warning">{pluralize(data.partners.pending, "solicitação pendente", "solicitações pendentes")}</Badge>
            ) : (
              "Nenhuma solicitação aguardando"
            )
          }
          href={{ href: "/admin/parceiros", label: data.partners.pending > 0 ? "Analisar solicitações" : "Ver parceiros" }}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <StatCard label="Hospedagens publicadas" value={formatNumber(data.listings.publishedAccommodations)} icon={BedDouble} detail={`de ${formatNumber(data.listings.totalAccommodations)} cadastradas`} />
        <StatCard label="Experiências publicadas" value={formatNumber(data.listings.publishedExperiences)} icon={MountainSnow} detail={`de ${formatNumber(data.listings.totalExperiences)} cadastradas`} />
        <StatCard label="Ocupação nos próximos 30 dias" value={percentFormatter.format(data.occupancy.next30Days.rate)} icon={CalendarCheck} detail={<OccupancyDetail window={data.occupancy.next30Days} />} />
        <StatCard label="Ocupação nos últimos 30 dias" value={percentFormatter.format(data.occupancy.last30Days.rate)} icon={CalendarCheck} detail={<OccupancyDetail window={data.occupancy.last30Days} />} />
        <StatCard
          label="Avaliação média das hospedagens"
          value={data.accommodationRating.count > 0 ? data.accommodationRating.average.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) : "—"}
          icon={Star}
          detail={pluralize(data.accommodationRating.count, "avaliação", "avaliações")}
          className="col-span-2 xl:col-span-1"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Receita simulada por mês" description={`Últimos 6 meses · ${formatCents(sixMonthNet)} líquidos`} className="lg:col-span-2">
          <ColumnChart data={revenuePoints} title="Receita simulada líquida por mês" formatValue={formatCents} formatAxis={(value) => compactCurrency.format(value / 100)} color="#0a3a2c" tickInterval={0} />
        </SectionCard>
        <SectionCard title="Reservas por situação" description={pluralize(data.reservations.total, "reserva no total", "reservas no total")}>
          {data.reservations.total > 0 ? <ReservationBreakdown data={data.reservations} /> : <EmptyState compact title="Nenhuma reserva ainda" description="As reservas aparecem aqui assim que forem feitas." />}
        </SectionCard>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Reservas por dia" description={`Últimos 30 dias · ${pluralize(dailyTotal, "reserva criada", "reservas criadas")}`} className="lg:col-span-2">
          {dailyTotal > 0 ? (
            <ColumnChart data={dailyPoints} title="Reservas criadas por dia nos últimos 30 dias" formatValue={(value) => pluralize(value, "reserva", "reservas")} color="#4f7a1f" />
          ) : (
            <EmptyState compact title="Nenhuma reserva nos últimos 30 dias" description="Quando turistas reservarem, o movimento diário aparece aqui." />
          )}
        </SectionCard>
        <SectionCard title="Experiências mais reservadas" description="Top 5 por número de reservas">
          <TopExperiences items={data.topExperiences} />
        </SectionCard>
      </div>
    </div>
  );
}
