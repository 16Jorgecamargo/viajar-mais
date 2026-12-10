"use client";

import { ArrowLeft, CreditCard, Star } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { ReviewForm } from "@/components/reviews/review-form";
import { paymentStatusMeta, Badge, ReservationStatusBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { NotFoundState } from "@/components/ui/not-found-state";
import { Panel } from "@/components/ui/panel";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { maskedCard } from "@/features/payments/card-format";
import { paymentMethodLabel, paymentTypeLabel } from "@/features/reservations/format";
import { useReservationQuery } from "@/features/reservations/hooks";
import { isApiError } from "@/lib/api-error";
import { formatCents, formatDateTime } from "@/lib/format";
import { CancelReservationDialog } from "./cancel-reservation-dialog";
import { ChangeReservationDialog } from "./change-reservation-dialog";
import { ReceiptDocument } from "./receipt-document";
import { ReservationSummaryCard } from "./reservation-summary-card";
import { StatusTimeline } from "./status-timeline";

function DetailSkeleton() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]" aria-busy="true" aria-label="Carregando reserva">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-10 w-2/3" />
        <div className="paper-light flex flex-col gap-3 rounded-sheet border border-cream-500/80 p-6">
          <Skeleton className="h-6 w-40" />
          <SkeletonText lines={4} />
        </div>
      </div>
      <Skeleton className="h-96 rounded-sheet" />
    </div>
  );
}

export function ReservationDetailView({ code }: { code: string }) {
  const query = useReservationQuery(code);

  useEffect(() => {
    if (query.data && window.location.hash === "#comprovante") {
      document.getElementById("comprovante")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [query.data]);

  if (query.isPending) return <DetailSkeleton />;
  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <NotFoundState
          title="Não encontramos esta reserva"
          description="Ela pode ter outro código ou pertencer a outra conta."
          action={
            <Link href="/conta/reservas" className={buttonVariants({ variant: "primary" })}>
              Voltar para reservas
            </Link>
          }
        />
      );
    }
    return <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }

  const reservation = query.data;
  const { actions } = reservation;
  const hasActions = actions.canPay || actions.canChange || actions.canCancel || actions.canReview;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link href="/conta/reservas" className="inline-flex items-center gap-1.5 self-start rounded-xs text-[0.95rem] font-semibold text-petrol-700 hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Minhas reservas
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-[1.9rem] font-bold leading-tight text-forest-900 sm:text-[2.2rem]">{reservation.listing.name}</h1>
          <ReservationStatusBadge status={reservation.status} />
        </div>
        {hasActions ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Ações da reserva">
            {actions.canPay ? (
              <Link href={`/reservar/${reservation.code}`} className={buttonVariants({ variant: "primary" })}>
                <CreditCard aria-hidden="true" />
                Pagar {formatCents(reservation.amountDueCents)}
              </Link>
            ) : null}
            {actions.canReview ? (
              <a href="#avaliar" className={buttonVariants({ variant: "secondary" })}>
                <Star aria-hidden="true" />
                Avaliar
              </a>
            ) : null}
            {actions.canChange ? <ChangeReservationDialog reservation={reservation} /> : null}
            {actions.canCancel ? <CancelReservationDialog reservation={reservation} /> : null}
          </div>
        ) : null}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {actions.canReview ? (
            <Panel id="avaliar" title="Como foi?" description="Sua avaliação ajuda outros viajantes e o parceiro.">
              <ReviewForm reservationCode={reservation.code} listingName={reservation.listing.name} />
            </Panel>
          ) : reservation.review ? (
            <Panel id="avaliacao" title="Sua avaliação">
              <div className="flex flex-col gap-2">
                <RatingStars value={reservation.review.rating} showValue={false} size="md" />
                {reservation.review.title ? <p className="font-semibold text-forest-900">{reservation.review.title}</p> : null}
                <p className="text-ink-soft">{reservation.review.comment}</p>
                <p className="text-[0.88rem] text-ink-muted">Enviada em {formatDateTime(reservation.review.createdAt)}</p>
              </div>
            </Panel>
          ) : null}

          <Panel id="linha-do-tempo" title="Linha do tempo">
            <StatusTimeline reservation={reservation} />
          </Panel>

          <Panel id="pagamentos" title="Pagamentos" description={reservation.refundCents > 0 ? `Estornado: ${formatCents(reservation.refundCents)}` : undefined}>
            {reservation.payments.length === 0 ? (
              <p className="text-ink-muted">Nenhum pagamento registrado ainda.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-dashed divide-cream-500">
                {reservation.payments.map((payment) => (
                  <li key={payment.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 flex-col">
                      <span className="font-semibold text-forest-900">
                        {paymentTypeLabel[payment.type]} · {paymentMethodLabel[payment.method]}
                        {payment.cardLastDigits ? ` · ${maskedCard(payment.cardLastDigits, payment.cardBrand)}` : ""}
                      </span>
                      <span className="text-[0.88rem] text-ink-muted">
                        {formatDateTime(payment.processedAt)} · <span className="font-mono">{payment.reference}</span>
                      </span>
                      {payment.failureReason ? <span className="text-[0.9rem] text-danger-700">{payment.failureReason}</span> : null}
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={paymentStatusMeta[payment.status].tone}>{paymentStatusMeta[payment.status].label}</Badge>
                      <span className="font-semibold tabular-nums text-forest-900">
                        {payment.type === "refund" ? "− " : ""}
                        {formatCents(payment.amountCents)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {reservation.receipt ? (
            <ReceiptDocument receipt={reservation.receipt} reservation={reservation} />
          ) : reservation.status === "pending_payment" ? (
            <p className="rounded-field border border-dashed border-cream-500 bg-cream-50 px-4 py-3 text-[0.95rem] text-ink-muted">O comprovante é emitido assim que o pagamento for aprovado.</p>
          ) : null}
        </div>
        <ReservationSummaryCard reservation={reservation} className="lg:sticky lg:top-24" />
      </div>
    </div>
  );
}
