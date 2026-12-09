"use client";

import type { QuoteRequest, ReservationDetail } from "@viajar/contracts";
import { addDays, parseISO, startOfDay } from "date-fns";
import { CalendarClock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { CountStepper } from "@/components/booking/count-stepper";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-field";
import { Skeleton } from "@/components/ui/skeleton";
import { bookingErrorMessage } from "@/features/reservations/format";
import { useAccommodationUnitsQuery, useChangeReservationMutation, useExperienceSessionsQuery, useQuoteQuery } from "@/features/reservations/hooks";
import { cn } from "@/lib/cn";
import { formatCents, formatDate, toIsoDate } from "@/lib/format";
import { useDebouncedValue } from "@/lib/use-debounced-value";

function LodgingChange({ reservation, onRequest }: { reservation: ReservationDetail; onRequest: (request: QuoteRequest | null) => void }) {
  const unitId = reservation.items[0]?.unitId ?? null;
  const quantity = reservation.items[0]?.quantity ?? 1;
  const units = useAccommodationUnitsQuery(reservation.listing.slug, true);
  const capacity = units.data?.find((unit) => unit.id === unitId)?.capacity ?? 30;
  const [range, setRange] = useState<DateRange | undefined>(
    reservation.checkIn && reservation.checkOut ? { from: parseISO(reservation.checkIn), to: parseISO(reservation.checkOut) } : undefined,
  );
  const [guests, setGuests] = useState(reservation.guests);
  const today = useMemo(() => startOfDay(new Date()), []);
  const maxGuests = Math.min(30, capacity * quantity);

  const request = useMemo<QuoteRequest | null>(() => {
    if (!unitId || !range?.from || !range.to) return null;
    return { selection: { kind: "lodging", unitId, checkIn: toIsoDate(range.from), checkOut: toIsoDate(range.to), guests: Math.min(guests, maxGuests), quantity } };
  }, [guests, maxGuests, quantity, range, unitId]);

  useEffect(() => onRequest(request), [onRequest, request]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-[0.98rem] font-semibold text-forest-900">Novas datas</span>
        <DateRangePicker value={range} onChange={setRange} fromDate={addDays(today, 1)} disabledDays={[{ before: addDays(today, 1) }]} />
      </div>
      <div className="rounded-field border border-cream-500 bg-cream-50 px-4 py-3">
        <CountStepper id="change-guests" label="Hóspedes" hint={`Até ${maxGuests} nesta acomodação`} value={Math.min(guests, maxGuests)} min={1} max={maxGuests} onChange={setGuests} />
      </div>
    </div>
  );
}

function ExperienceChange({ reservation, onRequest }: { reservation: ReservationDetail; onRequest: (request: QuoteRequest | null) => void }) {
  const sessions = useExperienceSessionsQuery(reservation.listing.slug, true);
  const currentSessionId = reservation.items[0]?.sessionId ?? null;
  const [sessionId, setSessionId] = useState<string | null>(currentSessionId);
  const [participants, setParticipants] = useState(reservation.guests);
  const [openedAt] = useState(() => Date.now());
  const upcoming = useMemo(
    () => (sessions.data ?? []).filter((session) => Date.parse(session.startsAt) > openedAt).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [openedAt, sessions.data],
  );
  const selected = upcoming.find((session) => session.id === sessionId);
  const seatLimit = selected ? selected.seatsLeft + (selected.id === currentSessionId ? reservation.guests : 0) : 50;
  const maxParticipants = Math.max(1, Math.min(50, seatLimit));

  const request = useMemo<QuoteRequest | null>(() => {
    if (!sessionId) return null;
    return { selection: { kind: "experience", sessionId, participants: Math.min(participants, maxParticipants) } };
  }, [maxParticipants, participants, sessionId]);

  useEffect(() => onRequest(request), [onRequest, request]);

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[0.98rem] font-semibold text-forest-900">Novo horário</legend>
        {sessions.isPending ? (
          <Skeleton className="h-32 w-full rounded-field" />
        ) : sessions.isError ? (
          <FormAlert message="Não conseguimos carregar os horários agora. Feche e tente de novo." />
        ) : upcoming.length === 0 ? (
          <p className="text-[0.95rem] text-ink-muted">Não há outros horários abertos para esta experiência.</p>
        ) : (
          <div role="radiogroup" aria-label="Horário" className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {upcoming.map((session) => {
              const active = session.id === sessionId;
              const seats = session.seatsLeft + (session.id === currentSessionId ? reservation.guests : 0);
              return (
                <button
                  key={session.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={seats <= 0}
                  onClick={() => setSessionId(session.id)}
                  className={cn(
                    "flex flex-col items-start rounded-field border px-3 py-2 text-left transition-colors disabled:opacity-50",
                    active ? "border-terracotta-600 bg-orange-100/45 shadow-[inset_0_0_0_1px_var(--color-terracotta-600)]" : "border-cream-500 bg-cream-50 hover:border-cream-600",
                  )}
                >
                  <span className="font-semibold text-forest-900">{formatDate(session.startsAt, "EEE, d MMM 'às' HH:mm")}</span>
                  <span className="text-[0.85rem] text-ink-muted">
                    {session.id === currentSessionId ? "Horário atual · " : ""}
                    {seats} {seats === 1 ? "vaga" : "vagas"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </fieldset>
      <div className="rounded-field border border-cream-500 bg-cream-50 px-4 py-3">
        <CountStepper id="change-participants" label="Participantes" value={Math.min(participants, maxParticipants)} min={1} max={maxParticipants} onChange={setParticipants} />
      </div>
    </div>
  );
}

export function ChangeReservationDialog({ reservation }: { reservation: ReservationDetail }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [request, setRequest] = useState<QuoteRequest | null>(null);
  const debounced = useDebouncedValue(request, 350);
  const quote = useQuoteQuery(open ? debounced : null);
  const mutation = useChangeReservationMutation(reservation.code);
  const stale = debounced !== request || quote.isFetching;
  const difference = quote.data ? quote.data.totalCents - reservation.paidCents : null;

  function submit() {
    if (!request) return;
    mutation.mutate(
      { selection: request.selection },
      {
        onSuccess: (detail) => {
          setOpen(false);
          if (detail.status === "pending_payment") router.push(`/reservar/${detail.code}`);
        },
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          mutation.reset();
          setRequest(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="paper">
          <CalendarClock aria-hidden="true" />
          Alterar reserva
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Alterar {reservation.kind === "lodging" ? "datas e hóspedes" : "horário e participantes"}</DialogTitle>
          <DialogDescription>Recalculamos o valor na hora. Se ficar mais caro, você paga só a diferença; se ficar mais barato, o excedente volta como estorno.</DialogDescription>
        </DialogHeader>
        {open ? (
          reservation.kind === "lodging" ? (
            <LodgingChange reservation={reservation} onRequest={setRequest} />
          ) : (
            <ExperienceChange reservation={reservation} onRequest={setRequest} />
          )
        ) : null}
        <div aria-live="polite" className="flex flex-col gap-2 rounded-field border border-dashed border-cream-500 bg-cream-50 px-4 py-3">
          {!request ? (
            <p className="text-[0.95rem] text-ink-muted">Escolha a nova combinação para ver o valor.</p>
          ) : quote.isPending || (stale && !quote.data) ? (
            <Skeleton className="h-12 w-full" />
          ) : quote.isError ? (
            <p className="text-[0.95rem] text-danger-600">{bookingErrorMessage(quote.error)}</p>
          ) : (
            <div className={cn("flex flex-col gap-1 transition-opacity", stale && "opacity-60")}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink-soft">Novo total</span>
                <span className="font-serif text-xl font-bold tabular-nums text-forest-900">{formatCents(quote.data.totalCents)}</span>
              </div>
              <div className="flex items-baseline justify-between gap-3 text-[0.95rem]">
                <span className="text-ink-muted">Já pago</span>
                <span className="tabular-nums text-ink-soft">{formatCents(reservation.paidCents)}</span>
              </div>
              {difference !== null && difference !== 0 ? (
                <p className={cn("text-[0.95rem] font-semibold", difference > 0 ? "text-terracotta-700" : "text-moss-700")}>
                  {difference > 0 ? `Você vai pagar mais ${formatCents(difference)} na próxima etapa.` : `Você recebe ${formatCents(-difference)} de volta como estorno.`}
                </p>
              ) : null}
              {!quote.data.available ? (
                <p className="text-[0.9rem] text-warning-800">A agenda pública aponta pouca disponibilidade. Sua vaga atual conta na hora de confirmar, então vale tentar.</p>
              ) : null}
            </div>
          )}
        </div>
        <FormAlert message={mutation.isError ? bookingErrorMessage(mutation.error) : null} />
        <DialogFooter>
          <Button variant="paper" onClick={() => setOpen(false)}>
            Voltar
          </Button>
          <Button onClick={submit} disabled={!request || stale || quote.isError} loading={mutation.isPending} loadingText="Alterando…">
            Confirmar alteração
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
