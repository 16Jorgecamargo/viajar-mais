import type { ReservationDetail } from "@viajar/contracts";
import { CalendarDays, MapPin, ShieldCheck, Ticket, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cancellationPolicyMeta, reservationKindLabel } from "@/features/reservations/format";
import { listingHref, peopleLabel, scheduleLabel } from "@/features/reservations/schedule";
import { cn } from "@/lib/cn";
import { formatCents } from "@/lib/format";

interface ReservationSummaryCardProps {
  reservation: ReservationDetail;
  footer?: ReactNode;
  className?: string;
}

export function ReservationSummaryCard({ reservation, footer, className }: ReservationSummaryCardProps) {
  const policy = cancellationPolicyMeta[reservation.cancellationPolicy];
  return (
    <section aria-labelledby="reservation-summary-title" className={cn("paper-light overflow-hidden rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]", className)}>
      <div className="relative">
        {reservation.listing.coverImage ? (
          <img src={reservation.listing.coverImage} alt="" className="aspect-[16/9] w-full object-cover" />
        ) : (
          <div className="aspect-[16/9] w-full bg-forest-100" />
        )}
        <span className="absolute left-4 top-4 rounded-xs bg-forest-900/85 px-2.5 py-1 text-[0.85rem] font-semibold text-cream-200">
          {reservationKindLabel[reservation.kind]}
        </span>
      </div>
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-col gap-1">
          <p className="font-mono text-[0.85rem] font-semibold tracking-wider text-terracotta-700">{reservation.code}</p>
          <h2 id="reservation-summary-title" className="font-serif text-[1.45rem] font-bold leading-tight text-forest-900">
            <Link href={listingHref(reservation.listing)} className="hover:underline hover:decoration-2 hover:underline-offset-4">
              {reservation.listing.name}
            </Link>
          </h2>
          {reservation.listing.destinationName || reservation.listing.partnerTradeName ? (
            <p className="flex items-center gap-1.5 text-[0.95rem] text-ink-muted">
              <MapPin aria-hidden="true" className="size-4 shrink-0" />
              {[reservation.listing.destinationName, reservation.listing.partnerTradeName].filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </div>
        <dl className="grid grid-cols-1 gap-2 rounded-field bg-cream-200/60 px-4 py-3 text-[0.98rem]">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Quando</dt>
            <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-terracotta-700" />
            <dd className="text-ink-soft">{scheduleLabel(reservation)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Pessoas</dt>
            <Users aria-hidden="true" className="size-4 shrink-0 text-terracotta-700" />
            <dd className="text-ink-soft">{peopleLabel(reservation)}</dd>
          </div>
        </dl>
        <ul className="flex flex-col gap-1.5 text-[0.98rem]">
          {reservation.items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-3">
              <span className="text-ink-soft">
                {item.label}
                {reservation.kind === "experience" && item.quantity > 1 ? <span className="text-ink-muted"> · {item.quantity} × {formatCents(item.unitPriceCents)}</span> : null}
              </span>
              <span className="shrink-0 tabular-nums">{formatCents(item.lineTotalCents)}</span>
            </li>
          ))}
          {reservation.discountCents > 0 ? (
            <li className="flex items-baseline justify-between gap-3 font-semibold text-moss-700">
              <span className="flex items-center gap-1.5">
                <Ticket aria-hidden="true" className="size-4" />
                Cupom {reservation.couponCode}
              </span>
              <span className="shrink-0 tabular-nums">− {formatCents(reservation.discountCents)}</span>
            </li>
          ) : null}
        </ul>
        <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-cream-500 pt-3">
          <span className="font-serif text-lg font-bold text-forest-900">Total</span>
          <span className="font-serif text-[1.6rem] font-bold leading-none tabular-nums text-forest-900">{formatCents(reservation.totalCents)}</span>
        </div>
        {reservation.couponCode ? (
          <p className="text-[0.9rem] text-moss-800">O cupom {reservation.couponCode} já foi aplicado no valor acima.</p>
        ) : null}
        <p className="flex items-start gap-2 text-[0.9rem] text-ink-muted">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-moss-700" />
          <span>
            <strong className="font-semibold text-ink-soft">Política {policy.label.toLowerCase()}.</strong> {policy.description}
          </span>
        </p>
        {footer}
      </div>
    </section>
  );
}
