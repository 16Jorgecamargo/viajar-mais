"use client";

import type { ReservationDetail } from "@viajar/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Clock, Hourglass, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Postmark, Stamp } from "@/components/art/stamp";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { Stepper } from "@/components/ui/stepper";
import { useReservationQuery } from "@/features/reservations/hooks";
import { reservationKeys } from "@/features/reservations/keys";
import { listingHref, peopleLabel, scheduleLabel } from "@/features/reservations/schedule";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { formatCents, formatDateTime } from "@/lib/format";
import { useSessionStore } from "@/stores/session";
import { PaymentForm } from "./payment-form";
import { ReservationSummaryCard } from "./reservation-summary-card";
import { useCountdown } from "./use-countdown";

const EXPIRED_REASON = "Prazo de pagamento expirado";

const steps = [
  { id: "choose", label: "Escolha" },
  { id: "pay", label: "Pagamento" },
  { id: "done", label: "Confirmação" },
];

function CheckoutSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_25rem]" aria-busy="true" aria-label="Carregando reserva">
      <div className="paper-light flex flex-col gap-5 rounded-sheet border border-cream-500/80 p-6">
        <Skeleton className="h-8 w-1/2" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-24 rounded-field" />
          <Skeleton className="h-24 rounded-field" />
          <Skeleton className="h-24 rounded-field" />
        </div>
        <Skeleton className="h-12 rounded-field" />
        <Skeleton className="h-13 rounded-pill" />
      </div>
      <div className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-0">
        <Skeleton className="aspect-[16/9] w-full rounded-none" />
        <div className="flex flex-col gap-3 p-6">
          <Skeleton className="h-7 w-3/4" />
          <SkeletonText lines={3} />
        </div>
      </div>
    </div>
  );
}

function CountdownBadge({ expiresAt, onExpire }: { expiresAt: string; onExpire: () => void }) {
  const { label, expired, remainingMs } = useCountdown(expiresAt);
  const firedRef = useRef(false);
  useEffect(() => {
    if (expired && !firedRef.current) {
      firedRef.current = true;
      onExpire();
    }
  }, [expired, onExpire]);
  const urgent = remainingMs < 3 * 60_000;
  return (
    <div
      role="timer"
      aria-live={urgent ? "assertive" : "off"}
      aria-label={`Tempo restante para pagar: ${label}`}
      className={cn(
        "flex items-center gap-3 rounded-field border px-4 py-3",
        urgent ? "border-danger-600/40 bg-danger-100 text-danger-700" : "border-orange-500/40 bg-warning-100/70 text-warning-800",
      )}
    >
      <Hourglass aria-hidden="true" className="size-5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-[0.95rem] font-semibold">{urgent ? "Corra, o prazo está acabando" : "Sua vaga está segura por alguns minutos"}</span>
        <span className="text-[0.88rem] opacity-90">Depois disso a reserva expira e as vagas voltam para a agenda.</span>
      </div>
      <span className="font-mono text-[1.6rem] font-bold tabular-nums leading-none">{label}</span>
    </div>
  );
}

function ConfirmationPanel({ reservation, celebrate }: { reservation: ReservationDetail; celebrate: boolean }) {
  const reduceMotion = useReducedMotion();
  const approved = reservation.payments.filter((payment) => payment.type === "charge" && payment.status === "approved").at(-1);
  return (
    <section aria-labelledby="confirmation-title" className="paper-light relative overflow-hidden rounded-sheet border border-cream-500/80 p-6 shadow-[var(--shadow-lift)] sm:p-8">
      <div className="pointer-events-none absolute -right-6 -top-4 sm:right-4 sm:top-2">
        <Postmark animate={celebrate} delay={0.15} />
      </div>
      <div className="relative flex flex-col gap-5">
        <Stamp animate={celebrate} delay={0.45} label="Selo de reserva confirmada" className="w-24 sm:w-28" />
        <motion.div
          initial={celebrate && !reduceMotion ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.3 }}
          className="flex flex-col gap-2"
        >
          <p className="font-mono text-[0.9rem] font-semibold tracking-wider text-terracotta-700">{reservation.code}</p>
          <h2 id="confirmation-title" className="font-serif text-[2rem] font-bold italic leading-tight text-forest-900 sm:text-[2.4rem]">
            Reserva confirmada!
          </h2>
          <p className="max-w-prose text-[1.05rem] text-ink-soft">
            {reservation.listing.name} · {scheduleLabel(reservation)} · {peopleLabel(reservation)}. Enviamos os detalhes para {reservation.customer?.email ?? "o seu e-mail"} e para a sua central de notificações.
          </p>
        </motion.div>
        <dl className="grid grid-cols-1 gap-3 rounded-field border border-dashed border-cream-500 bg-cream-50/70 px-4 py-3 text-[0.98rem] sm:grid-cols-3">
          <div>
            <dt className="text-[0.85rem] text-ink-muted">Valor pago</dt>
            <dd className="font-semibold tabular-nums text-forest-900">{formatCents(reservation.paidCents)}</dd>
          </div>
          {approved ? (
            <div>
              <dt className="text-[0.85rem] text-ink-muted">Pago em</dt>
              <dd className="font-semibold text-forest-900">{formatDateTime(approved.processedAt)}</dd>
            </div>
          ) : null}
          {reservation.receipt ? (
            <div>
              <dt className="text-[0.85rem] text-ink-muted">Comprovante</dt>
              <dd className="font-mono font-semibold text-forest-900">{reservation.receipt.number}</dd>
            </div>
          ) : null}
        </dl>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={`/conta/reservas/${reservation.code}#comprovante`} className={buttonVariants({ variant: "primary", size: "lg" })}>
            <ReceiptText aria-hidden="true" />
            Ver comprovante
          </Link>
          <Link href="/conta/reservas" className={buttonVariants({ variant: "paper", size: "lg" })}>
            Minhas reservas
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ExpiredState({ reservation }: { reservation: ReservationDetail }) {
  return (
    <EmptyState
      art="train"
      title="O prazo para pagar terminou"
      description="Passaram os 15 minutos e as vagas voltaram para a agenda. Você pode reservar de novo em poucos passos."
      action={
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={listingHref(reservation.listing)} className={buttonVariants({ variant: "primary" })}>
            Reservar de novo
          </Link>
          <Link href={`/conta/reservas/${reservation.code}`} className={buttonVariants({ variant: "paper" })}>
            Ver detalhes
          </Link>
        </div>
      }
    />
  );
}

function PendingPayment({ reservation, onApproved, onExpire }: { reservation: ReservationDetail; onApproved: () => void; onExpire: () => void }) {
  const { expired } = useCountdown(reservation.expiresAt);
  const declinedAttempts = reservation.payments.filter((payment) => payment.status === "declined");
  if (expired) return <ExpiredState reservation={reservation} />;
  return (
    <section aria-labelledby="payment-title" className="paper-light flex flex-col gap-5 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 id="payment-title" className="font-serif text-[1.6rem] font-bold leading-tight text-forest-900">
          {reservation.paidCents > 0 ? "Pague a diferença da alteração" : "Falta pouco: confirme o pagamento"}
        </h2>
        <p className="text-[1rem] text-ink-muted">
          {reservation.paidCents > 0
            ? `Você já pagou ${formatCents(reservation.paidCents)}. Falta ${formatCents(reservation.amountDueCents)} para confirmar a alteração.`
            : "Revise o resumo e escolha como quer pagar. Tudo aqui é uma simulação segura."}
        </p>
      </div>
      {reservation.expiresAt ? <CountdownBadge expiresAt={reservation.expiresAt} onExpire={onExpire} /> : null}
      {declinedAttempts.length > 0 ? (
        <details className="rounded-field border border-cream-500 bg-cream-50 px-4 py-2.5 text-[0.92rem]">
          <summary className="cursor-pointer font-semibold text-ink-soft">
            {declinedAttempts.length === 1 ? "1 tentativa recusada" : `${declinedAttempts.length} tentativas recusadas`}
          </summary>
          <ul className="mt-2 flex flex-col gap-1 text-ink-muted">
            {declinedAttempts.map((attempt) => (
              <li key={attempt.id} className="flex items-start gap-2">
                <Clock aria-hidden="true" className="mt-1 size-3.5 shrink-0" />
                {formatDateTime(attempt.processedAt)} · {attempt.failureReason ?? "Recusado pela simulação"}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <PaymentForm
        reservation={reservation}
        onApproved={() => {
          onApproved();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </section>
  );
}

export function CheckoutView({ code }: { code: string }) {
  const status = useSessionStore((state) => state.status);
  const queryClient = useQueryClient();
  const query = useReservationQuery(code);
  const [celebrate, setCelebrate] = useState(false);

  if (status === "anonymous") {
    return (
      <EmptyState
        art="capybara"
        title="Entre para continuar sua reserva"
        description="Esta etapa mostra dados de pagamento, por isso precisamos saber que é você."
        action={
          <Link href={`/entrar?next=${encodeURIComponent(`/reservar/${code}`)}`} className={buttonVariants({ variant: "primary" })}>
            Entrar
          </Link>
        }
      />
    );
  }

  if (query.isPending) return <CheckoutSkeleton />;

  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <NotFoundState
          title="Não encontramos esta reserva"
          description="Confira o código ou veja a lista das suas reservas."
          action={
            <Link href="/conta/reservas" className={buttonVariants({ variant: "primary" })}>
              Ver minhas reservas
            </Link>
          }
        />
      );
    }
    return <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }

  const reservation = query.data;
  const expired = reservation.status === "cancelled" && reservation.cancellationReason === EXPIRED_REASON;
  const done = reservation.status === "confirmed" || reservation.status === "completed";
  const current = done ? 2 : 1;

  return (
    <div className="flex flex-col gap-6">
      <Stepper steps={steps} current={current} className="mx-auto w-full max-w-xl" label="Etapas da reserva" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="flex flex-col gap-5">
          {done ? (
            <ConfirmationPanel reservation={reservation} celebrate={celebrate} />
          ) : reservation.status === "pending_payment" ? (
            <PendingPayment reservation={reservation} onApproved={() => setCelebrate(true)} onExpire={() => void queryClient.invalidateQueries({ queryKey: reservationKeys.detail(code) })} />
          ) : expired ? (
            <ExpiredState reservation={reservation} />
          ) : (
            <EmptyState
              art="compass"
              title="Esta reserva foi cancelada"
              description={reservation.cancellationReason ?? "Ela não pode mais ser paga. Veja os detalhes na sua conta."}
              action={
                <Link href={`/conta/reservas/${reservation.code}`} className={buttonVariants({ variant: "primary" })}>
                  Ver detalhes
                </Link>
              }
            />
          )}
        </div>
        <ReservationSummaryCard reservation={reservation} className="lg:sticky lg:top-24" />
      </div>
    </div>
  );
}
