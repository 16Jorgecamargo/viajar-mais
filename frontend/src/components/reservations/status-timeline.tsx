import type { ReservationDetail } from "@viajar/contracts";
import { BadgeCheck, CircleDot, CircleX, CreditCard, Flag, RotateCcw, Undo2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { maskedCard } from "@/features/payments/card-format";
import { paymentMethodLabel } from "@/features/reservations/format";
import { cn } from "@/lib/cn";
import { formatCents, formatDateTime } from "@/lib/format";

interface TimelineEvent {
  id: string;
  at: string;
  title: string;
  detail?: string;
  icon: LucideIcon;
  tone: "neutral" | "success" | "danger" | "info";
}

const toneClass: Record<TimelineEvent["tone"], string> = {
  neutral: "border-cream-600/60 bg-cream-50 text-ink-muted",
  success: "border-moss-700 bg-moss-100 text-moss-800",
  danger: "border-danger-600/60 bg-danger-100 text-danger-700",
  info: "border-petrol-700/50 bg-petrol-100 text-petrol-800",
};

function buildEvents(reservation: ReservationDetail): TimelineEvent[] {
  const events: TimelineEvent[] = [{ id: "created", at: reservation.createdAt, title: "Reserva criada", detail: "Vaga segura por 15 minutos para o pagamento.", icon: CircleDot, tone: "neutral" }];
  for (const payment of reservation.payments) {
    if (payment.type === "refund") {
      events.push({ id: payment.id, at: payment.processedAt, title: `Estorno de ${formatCents(payment.amountCents)}`, detail: paymentMethodLabel[payment.method], icon: Undo2, tone: "info" });
    } else if (payment.status === "declined") {
      events.push({ id: payment.id, at: payment.processedAt, title: "Pagamento recusado", detail: payment.failureReason ?? paymentMethodLabel[payment.method], icon: CircleX, tone: "danger" });
    } else {
      events.push({
        id: payment.id,
        at: payment.processedAt,
        title: `Pagamento aprovado · ${formatCents(payment.amountCents)}`,
        detail: `${paymentMethodLabel[payment.method]}${payment.cardLastDigits ? ` · ${maskedCard(payment.cardLastDigits, payment.cardBrand)}` : ""}`,
        icon: CreditCard,
        tone: "success",
      });
    }
  }
  if (reservation.confirmedAt) events.push({ id: "confirmed", at: reservation.confirmedAt, title: "Reserva confirmada", icon: BadgeCheck, tone: "success" });
  if (reservation.completedAt) events.push({ id: "completed", at: reservation.completedAt, title: "Viagem concluída", detail: "Já dá para avaliar.", icon: Flag, tone: "info" });
  if (reservation.cancelledAt) {
    events.push({ id: "cancelled", at: reservation.cancelledAt, title: "Reserva cancelada", detail: reservation.cancellationReason ?? undefined, icon: RotateCcw, tone: "danger" });
  }
  return events.sort((a, b) => a.at.localeCompare(b.at));
}

export function StatusTimeline({ reservation }: { reservation: ReservationDetail }) {
  const events = buildEvents(reservation);
  return (
    <ol className="relative flex flex-col gap-4">
      {events.map((event, index) => {
        const Icon = event.icon;
        const last = index === events.length - 1;
        return (
          <li key={event.id} className="relative flex gap-3">
            {!last ? <span aria-hidden="true" className="absolute left-[1.05rem] top-9 h-[calc(100%-1.25rem)] border-l-2 border-dashed border-cream-500" /> : null}
            <span className={cn("relative z-10 grid size-[2.1rem] shrink-0 place-items-center rounded-full border-2", toneClass[event.tone])}>
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <div className="flex min-w-0 flex-col pt-1">
              <span className="font-semibold text-forest-900">{event.title}</span>
              <time dateTime={event.at} className="text-[0.88rem] text-ink-muted">
                {formatDateTime(event.at)}
              </time>
              {event.detail ? <span className="text-[0.92rem] text-ink-soft">{event.detail}</span> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
