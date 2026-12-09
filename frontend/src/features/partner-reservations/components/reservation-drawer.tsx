"use client";

import type { ReservationSummary } from "@viajar/contracts";
import { BedDouble, CalendarDays, CheckCircle2, Mail, Tent, Users, XCircle } from "lucide-react";
import { parseISO } from "date-fns";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/partner/confirm-dialog";
import { ReservationStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { errorMessage } from "@/lib/api-error";
import { formatCents, formatDate, formatDateTime, toIsoDate } from "@/lib/format";
import { useCompleteReservationMutation } from "../hooks";
import { reservationPeople, reservationWhen } from "./reservation-format";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[0.9rem] text-ink-muted">{label}</dt>
      <dd className="font-medium text-forest-900">{children}</dd>
    </div>
  );
}

interface ReservationDrawerProps {
  reservation: ReservationSummary | null;
  onOpenChange: (open: boolean) => void;
  onCancel: (reservation: ReservationSummary) => void;
}

export function ReservationDrawer({ reservation, onOpenChange, onCancel }: ReservationDrawerProps) {
  const complete = useCompleteReservationMutation();
  const [confirmComplete, setConfirmComplete] = useState(false);
  const canComplete = reservation?.status === "confirmed";
  const canCancel = reservation?.status === "confirmed" || reservation?.status === "pending_payment";
  const KindIcon = reservation?.kind === "lodging" ? BedDouble : Tent;
  const serviceStart = reservation?.checkIn ?? reservation?.startsAt ?? null;
  const [today] = useState(() => toIsoDate(new Date()));
  const notYet = serviceStart ? toIsoDate(parseISO(serviceStart)) > today : false;

  return (
    <>
      <Sheet open={Boolean(reservation)} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-[min(30rem,94vw)] overflow-y-auto">
          {reservation ? (
            <div className="flex min-h-full flex-col">
              <div className="border-b border-cream-500 bg-moss-100/70 px-6 pb-5 pt-8">
                <ReservationStatusBadge status={reservation.status} />
                <SheetTitle className="mt-2 pr-8 font-serif text-[1.7rem] font-bold leading-tight tabular-nums text-forest-900">{reservation.code}</SheetTitle>
                <SheetDescription className="mt-1 inline-flex items-center gap-1.5 text-ink-soft">
                  <KindIcon aria-hidden="true" className="size-4 text-moss-700" />
                  {reservation.listing.name}
                </SheetDescription>
              </div>
              <div className="flex flex-1 flex-col gap-6 px-6 py-6">
                <section aria-label="Hóspede" className="flex flex-col gap-1 rounded-field border border-cream-500 bg-cream-50 p-4">
                  <p className="text-[0.9rem] text-ink-muted">{reservation.kind === "lodging" ? "Hóspede responsável" : "Responsável pela reserva"}</p>
                  <p className="font-semibold text-forest-900">{reservation.customer?.name ?? "Cliente removido"}</p>
                  {reservation.customer?.email ? (
                    <a href={`mailto:${reservation.customer.email}`} className="inline-flex items-center gap-1.5 text-[0.95rem] text-petrol-700 underline decoration-petrol-700/40 underline-offset-4">
                      <Mail aria-hidden="true" className="size-3.5" />
                      {reservation.customer.email}
                    </a>
                  ) : null}
                </section>
                <dl className="grid grid-cols-2 gap-4">
                  <Row label={reservation.kind === "lodging" ? "Estadia" : "Sessão"}>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays aria-hidden="true" className="size-4 text-ink-muted" />
                      {reservationWhen(reservation)}
                    </span>
                  </Row>
                  <Row label="Pessoas">
                    <span className="inline-flex items-center gap-1.5">
                      <Users aria-hidden="true" className="size-4 text-ink-muted" />
                      {reservationPeople(reservation)}
                    </span>
                  </Row>
                  <Row label="Valor total">{formatCents(reservation.totalCents)}</Row>
                  <Row label="Destino">{reservation.listing.destinationName ?? "Não informado"}</Row>
                  <Row label="Criada em">{formatDateTime(reservation.createdAt)}</Row>
                  {reservation.status === "pending_payment" && reservation.expiresAt ? <Row label="Pagamento expira">{formatDateTime(reservation.expiresAt)}</Row> : null}
                </dl>
                {reservation.status === "pending_payment" ? (
                  <p className="rounded-field bg-warning-100 px-4 py-3 text-[0.95rem] text-warning-800">O hóspede ainda não concluiu o pagamento. Se não pagar até o prazo, a reserva expira e as vagas voltam ao calendário.</p>
                ) : null}
              </div>
              {canComplete || canCancel ? (
                <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-cream-500 bg-cream-100/95 px-6 py-4 backdrop-blur-sm sm:flex-row sm:justify-end">
                  {canCancel ? (
                    <Button variant="paper" onClick={() => onCancel(reservation)}>
                      <XCircle aria-hidden="true" />
                      Cancelar reserva
                    </Button>
                  ) : null}
                  {canComplete ? (
                    <div className="flex flex-col items-stretch gap-1 sm:items-end">
                      <Button variant="secondary" onClick={() => setConfirmComplete(true)} disabled={notYet} aria-describedby={notYet ? "complete-hint" : undefined}>
                        <CheckCircle2 aria-hidden="true" />
                        Marcar como concluída
                      </Button>
                      {notYet && serviceStart ? (
                        <p id="complete-hint" className="text-[0.88rem] text-ink-muted">
                          Disponível a partir de {formatDate(serviceStart)}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={confirmComplete}
        onOpenChange={setConfirmComplete}
        title="Marcar como concluída?"
        description="Confirme que o serviço foi prestado. Depois de concluída, o hóspede passa a poder avaliar a reserva."
        confirmLabel="Concluir reserva"
        pendingLabel="Concluindo…"
        pending={complete.isPending}
        onConfirm={() => {
          if (!reservation) return;
          complete.mutate(reservation.code, {
            onSuccess: () => {
              toast.success(`Reserva ${reservation.code} concluída.`);
              setConfirmComplete(false);
              onOpenChange(false);
            },
            onError: (error) => {
              toast.error(errorMessage(error));
              setConfirmComplete(false);
            },
          });
        }}
      />
    </>
  );
}
