"use client";

import type { AccommodationDetail, ExperienceDetail, PublicSession, QuoteRequest } from "@viajar/contracts";
import { addDays, isBefore, isSameDay, parseISO, startOfDay } from "date-fns";
import { CalendarDays, Clock, Lock, Users } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { DateRangePicker } from "@/components/ui/date-picker";
import { FormAlert } from "@/components/ui/form-field";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { bookingErrorMessage } from "@/features/reservations/format";
import { useAvailabilityQuery, useCreateReservationMutation, useQuoteQuery } from "@/features/reservations/hooks";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { formatCents, formatDate, toIsoDate } from "@/lib/format";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useSessionStore } from "@/stores/session";
import { CountStepper } from "./count-stepper";
import { CouponField, QuoteSummary } from "./quote-summary";

const AVAILABILITY_WINDOW_DAYS = 240;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

function readInt(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function readDate(value: string | null): string | null {
  return value && isoDatePattern.test(value) ? value : null;
}

function useUrlState() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const update = useCallback(
    (patch: Record<string, string | number | null | undefined>) => {
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      const query = next.toString();
      window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
    },
    [pathname],
  );
  return { searchParams, pathname, update };
}

function useReserveAction() {
  const router = useRouter();
  const status = useSessionStore((state) => state.status);
  const createMutation = useCreateReservationMutation();
  const attemptRef = useRef<{ signature: string; key: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reserve = useCallback(
    (request: QuoteRequest, onConflict: () => void) => {
      if (status !== "authenticated") {
        const next = `${window.location.pathname}${window.location.search}`;
        router.push(`/entrar?next=${encodeURIComponent(next)}`);
        return;
      }
      const signature = JSON.stringify(request);
      if (!attemptRef.current || attemptRef.current.signature !== signature) {
        attemptRef.current = { signature, key: crypto.randomUUID() };
      }
      setError(null);
      createMutation.mutate(
        { ...request, idempotencyKey: attemptRef.current.key },
        {
          onSuccess: (detail) => router.push(`/reservar/${detail.code}`),
          onError: (cause) => {
            setError(bookingErrorMessage(cause));
            if (isApiError(cause) && cause.status < 500) attemptRef.current = null;
            if (isApiError(cause) && (cause.code === "RESERVATION_UNAVAILABLE" || cause.code === "CAPACITY_EXCEEDED")) onConflict();
          },
        },
      );
    },
    [createMutation, router, status],
  );

  return { reserve, error, setError, pending: createMutation.isPending || createMutation.isSuccess, anonymous: status === "anonymous" };
}

interface PanelFrameProps {
  title: string;
  priceLabel: ReactNode;
  mobileSummary: ReactNode;
  mobileCta: string;
  children: ReactNode;
}

function PanelFrame({ title, priceLabel, mobileSummary, mobileCta, children }: PanelFrameProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <>
      <aside aria-label={title} className="hidden lg:sticky lg:top-24 lg:block">
        <div className="paper-light flex max-h-[calc(100dvh-7rem)] flex-col gap-5 overflow-y-auto overscroll-contain rounded-sheet border border-cream-500/80 p-6 shadow-[var(--shadow-lift)] [scrollbar-width:thin]">
          <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-cream-500 pb-4">
            <h2 className="font-serif text-[1.35rem] font-bold leading-tight text-forest-900">{title}</h2>
            <div className="text-right">{priceLabel}</div>
          </div>
          {children}
        </div>
      </aside>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-cream-500 bg-cream-50/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-[0_-8px_24px_-12px_rgb(48_30_8/0.45)] backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="min-w-0">{mobileSummary}</div>
          <Button onClick={() => setSheetOpen(true)} className="shrink-0">
            {mobileCta}
          </Button>
        </div>
      </div>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="lg:hidden">
          <div className="flex flex-col gap-1 border-b border-dashed border-cream-500 px-5 pb-3 pt-5 pr-16">
            <SheetTitle className="font-serif text-[1.3rem] font-bold text-forest-900">{title}</SheetTitle>
            <SheetDescription className="text-[0.95rem] text-ink-muted">Escolha os detalhes e confira o valor antes de reservar.</SheetDescription>
          </div>
          <div className="flex flex-col gap-5 overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-4">{children}</div>
        </SheetContent>
      </Sheet>
      <div aria-hidden="true" className="h-24 lg:hidden" />
    </>
  );
}

function ReserveButton({ onClick, disabled, pending, anonymous }: { onClick: () => void; disabled: boolean; pending: boolean; anonymous: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <Button size="lg" block onClick={onClick} disabled={disabled} loading={pending} loadingText="Segurando sua vaga…">
        {anonymous ? <Lock aria-hidden="true" /> : null}
        {anonymous ? "Entrar para reservar" : "Reservar"}
      </Button>
      <p className="text-center text-[0.88rem] text-ink-muted">
        {anonymous ? "Sua escolha fica guardada enquanto você entra." : "Você só paga na próxima etapa. A vaga fica segura por 15 minutos."}
      </p>
    </div>
  );
}

function AccommodationBookingInner({ accommodation }: { accommodation: AccommodationDetail }) {
  const { searchParams, update } = useUrlState();
  const units = accommodation.units;
  const unitParam = searchParams.get("unit");
  const unit = units.find((entry) => entry.id === unitParam) ?? units[0];
  const quantity = readInt(searchParams.get("quantity"), 1, 1, 10);
  const maxGuests = Math.min(30, (unit?.capacity ?? 1) * quantity);
  const guests = readInt(searchParams.get("guests"), Math.min(2, maxGuests), 1, maxGuests);
  const checkIn = readDate(searchParams.get("checkIn"));
  const checkOutRaw = readDate(searchParams.get("checkOut"));
  const checkOut = checkIn && checkOutRaw && checkOutRaw > checkIn ? checkOutRaw : null;
  const coupon = searchParams.get("coupon") ?? "";
  const { reserve, error, setError, pending, anonymous } = useReserveAction();

  const today = useMemo(() => startOfDay(new Date()), []);
  const availabilityParams = useMemo(
    () => (unit ? { slug: accommodation.slug, unitId: unit.id, from: toIsoDate(today), to: toIsoDate(addDays(today, AVAILABILITY_WINDOW_DAYS)) } : null),
    [accommodation.slug, today, unit],
  );
  const availability = useAvailabilityQuery(availabilityParams);

  const blockedDays = useMemo(() => {
    const days = availability.data?.days ?? [];
    return days.filter((day) => day.closed || day.availableUnits < quantity).map((day) => parseISO(day.date));
  }, [availability.data, quantity]);

  const range: DateRange | undefined = checkIn ? { from: parseISO(checkIn), to: checkOut ? parseISO(checkOut) : undefined } : undefined;

  const rangeHitsBlocked = useMemo(() => {
    if (!checkIn || !checkOut) return false;
    const start = parseISO(checkIn);
    const end = parseISO(checkOut);
    return blockedDays.some((day) => !isBefore(day, start) && isBefore(day, end));
  }, [blockedDays, checkIn, checkOut]);

  const request = useMemo<QuoteRequest | null>(() => {
    if (!unit || !checkIn || !checkOut) return null;
    return {
      selection: { kind: "lodging", unitId: unit.id, checkIn, checkOut, guests, quantity },
      ...(coupon ? { couponCode: coupon } : {}),
    };
  }, [checkIn, checkOut, coupon, guests, quantity, unit]);
  const debouncedRequest = useDebouncedValue(request, 350);
  const quote = useQuoteQuery(debouncedRequest);
  const quoteData = request ? quote.data : undefined;
  const stale = quote.isFetching || debouncedRequest !== request;

  if (!unit) {
    return (
      <PanelFrame title="Reserve sua estadia" priceLabel={null} mobileSummary={<span className="text-ink-muted">Sem acomodações abertas</span>} mobileCta="Ver detalhes">
        <p className="text-[0.98rem] text-ink-muted">Esta hospedagem ainda não abriu acomodações para reserva. Salve nos favoritos e volte em breve.</p>
      </PanelFrame>
    );
  }

  const unavailable = Boolean(quoteData && !quoteData.available) || rangeHitsBlocked;
  const canReserve = Boolean(request && quoteData && quoteData.available && !rangeHitsBlocked && !stale);
  const fromPrice = accommodation.fromPriceCents ?? unit.basePriceCents;

  const priceLabel = quoteData?.available ? (
    <>
      <span className="block font-serif text-[1.5rem] font-bold leading-none text-forest-900">{formatCents(quoteData.totalCents)}</span>
      <span className="text-[0.88rem] text-ink-muted">{quoteData.nights} {quoteData.nights === 1 ? "noite" : "noites"}</span>
    </>
  ) : (
    <>
      <span className="text-[0.85rem] text-ink-muted">a partir de</span>
      <span className="block font-serif text-[1.5rem] font-bold leading-none text-forest-900">{formatCents(fromPrice)}</span>
      <span className="text-[0.85rem] text-ink-muted">por noite</span>
    </>
  );

  const mobileSummary =
    checkIn && checkOut ? (
      <>
        <span className="block font-serif text-lg font-bold leading-tight text-forest-900">{quoteData?.available ? formatCents(quoteData.totalCents) : formatCents(fromPrice)}</span>
        <span className="block truncate text-[0.88rem] text-ink-muted">
          {formatDate(checkIn, "d MMM")} – {formatDate(checkOut, "d MMM")} · {guests} {guests === 1 ? "hóspede" : "hóspedes"}
        </span>
      </>
    ) : (
      <>
        <span className="block text-[0.85rem] text-ink-muted">a partir de</span>
        <span className="block font-serif text-lg font-bold leading-tight text-forest-900">{formatCents(fromPrice)} / noite</span>
      </>
    );

  return (
    <PanelFrame title="Reserve sua estadia" priceLabel={priceLabel} mobileSummary={mobileSummary} mobileCta={checkIn && checkOut ? "Revisar e reservar" : "Escolher datas"}>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[0.98rem] font-semibold text-forest-900">Acomodação</legend>
        <div role="radiogroup" aria-label="Acomodação" className="flex flex-col gap-2">
          {units.map((entry) => {
            const selected = entry.id === unit.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setError(null);
                  update({ unit: entry.id, guests: Math.min(guests, entry.capacity * quantity) });
                }}
                className={cn(
                  "flex items-start justify-between gap-3 rounded-field border px-4 py-3 text-left transition-[border-color,background-color,box-shadow]",
                  selected ? "border-terracotta-600 bg-orange-100/45 shadow-[inset_0_0_0_1px_var(--color-terracotta-600)]" : "border-cream-500 bg-cream-50 hover:border-cream-600",
                )}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold text-forest-900">{entry.name}</span>
                  <span className="text-[0.88rem] text-ink-muted">
                    Até {entry.capacity} {entry.capacity === 1 ? "pessoa" : "pessoas"}
                    {entry.bedSetup ? ` · ${entry.bedSetup}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-semibold tabular-nums text-forest-900">{formatCents(entry.basePriceCents)}</span>
                  <span className="block text-[0.8rem] text-ink-muted">por noite</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <span id="booking-dates-label" className="flex items-center justify-between gap-2 text-[0.98rem] font-semibold text-forest-900">
          Entrada e saída
          {availability.isFetching ? <span className="text-[0.85rem] font-normal text-ink-muted">Conferindo agenda…</span> : null}
        </span>
        {availability.isPending && availabilityParams ? (
          <Skeleton className="h-12 w-full rounded-field" />
        ) : (
          <DateRangePicker
            aria-describedby="booking-dates-label"
            value={range}
            fromDate={today}
            disabledDays={[{ before: today }, { after: addDays(today, AVAILABILITY_WINDOW_DAYS) }, ...blockedDays]}
            onChange={(next) => {
              setError(null);
              update({ checkIn: next?.from ? toIsoDate(next.from) : null, checkOut: next?.to && next.from && !isSameDay(next.from, next.to) ? toIsoDate(next.to) : null });
            }}
          />
        )}
        {availability.isError ? (
          <p className="text-[0.9rem] text-danger-600">
            Não conseguimos carregar a agenda agora.{" "}
            <button type="button" onClick={() => availability.refetch()} className="font-semibold underline underline-offset-2">
              Tentar de novo
            </button>
          </p>
        ) : (
          <p className="text-[0.85rem] text-ink-muted">
            Check-in a partir das {accommodation.checkInTime} · check-out até {accommodation.checkOutTime}. Dias riscados estão lotados.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-field border border-cream-500 bg-cream-50 px-4 py-3">
        <CountStepper
          id="booking-guests"
          label="Hóspedes"
          hint={`Máximo de ${maxGuests} para ${quantity === 1 ? "esta acomodação" : `${quantity} acomodações`}`}
          value={guests}
          min={1}
          max={maxGuests}
          onChange={(value) => update({ guests: value })}
        />
        <div className="border-t border-dashed border-cream-500" />
        <CountStepper
          id="booking-quantity"
          label="Acomodações"
          hint="Quantas unidades iguais você quer"
          value={quantity}
          min={1}
          max={10}
          onChange={(value) => update({ quantity: value })}
        />
      </div>

      {request ? (
        <>
          <CouponField id="booking-coupon" value={coupon} applied={quoteData?.couponApplied} error={quoteData?.couponError} onApply={(code) => update({ coupon: code || null })} />
          {quote.isError && !quoteData ? (
            <FormAlert message={bookingErrorMessage(quote.error)} />
          ) : unavailable ? (
            <FormAlert message="Não há disponibilidade para todas as noites escolhidas. Tente outras datas ou outra acomodação." />
          ) : (
            <QuoteSummary quote={quoteData} loading={quote.isFetching || stale} stale={stale && Boolean(quoteData)} policy={accommodation.cancellationPolicy} />
          )}
        </>
      ) : (
        <p className="flex items-start gap-2 rounded-field bg-cream-200/70 px-4 py-3 text-[0.95rem] text-ink-soft">
          <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-terracotta-700" />
          Escolha as datas para ver o valor total com todas as noites.
        </p>
      )}

      <FormAlert message={error} />
      <ReserveButton
        anonymous={anonymous}
        pending={pending}
        disabled={anonymous ? !request || unavailable : !canReserve}
        onClick={() => {
          if (request) reserve(request, () => void availability.refetch());
        }}
      />
    </PanelFrame>
  );
}

function sessionDayKey(session: PublicSession): string {
  return toIsoDate(parseISO(session.startsAt));
}

function ExperienceBookingInner({ experience }: { experience: ExperienceDetail }) {
  const router = useRouter();
  const { searchParams, update } = useUrlState();
  const { reserve, error, setError, pending, anonymous } = useReserveAction();
  const [openedAt] = useState(() => Date.now());
  const sessions = useMemo(
    () => experience.sessions.filter((session) => Date.parse(session.startsAt) > openedAt).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [experience.sessions, openedAt],
  );
  const sessionParam = searchParams.get("session");
  const session = sessions.find((entry) => entry.id === sessionParam) ?? null;
  const sessionId = session ? sessionParam : null;
  const firstOpen = sessions.find((entry) => entry.seatsLeft > 0) ?? null;
  const dayParam = readDate(searchParams.get("day"));
  const activeDay = session ? sessionDayKey(session) : (dayParam ?? (firstOpen ? sessionDayKey(firstOpen) : null));
  const maxParticipants = Math.max(1, Math.min(50, session?.seatsLeft ?? experience.maxCapacity));
  const participants = readInt(searchParams.get("participants"), 1, 1, maxParticipants);
  const coupon = searchParams.get("coupon") ?? "";

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, PublicSession[]>();
    for (const entry of sessions) {
      const key = sessionDayKey(entry);
      map.set(key, [...(map.get(key) ?? []), entry]);
    }
    return map;
  }, [sessions]);
  const openDays = useMemo(
    () => [...sessionsByDay.entries()].filter(([, list]) => list.some((entry) => entry.seatsLeft > 0)).map(([key]) => parseISO(key)),
    [sessionsByDay],
  );
  const daySessions = activeDay ? (sessionsByDay.get(activeDay) ?? []) : [];

  const request = useMemo<QuoteRequest | null>(() => {
    if (!sessionId) return null;
    return { selection: { kind: "experience", sessionId, participants }, ...(coupon ? { couponCode: coupon } : {}) };
  }, [coupon, participants, sessionId]);
  const debouncedRequest = useDebouncedValue(request, 350);
  const quote = useQuoteQuery(debouncedRequest);
  const quoteData = request ? quote.data : undefined;
  const stale = quote.isFetching || debouncedRequest !== request;
  const unavailable = Boolean(quoteData && !quoteData.available);
  const canReserve = Boolean(request && quoteData?.available && !stale);

  const priceLabel = (
    <>
      <span className="block font-serif text-[1.5rem] font-bold leading-none text-forest-900">
        {formatCents(quoteData?.available ? quoteData.totalCents : (session?.priceCents ?? experience.pricePerPersonCents))}
      </span>
      <span className="text-[0.85rem] text-ink-muted">{quoteData?.available ? `${participants} ${participants === 1 ? "pessoa" : "pessoas"}` : "por pessoa"}</span>
    </>
  );

  if (sessions.length === 0) {
    return (
      <PanelFrame title="Garanta seu lugar" priceLabel={priceLabel} mobileSummary={<span className="text-[0.95rem] text-ink-muted">Sem horários abertos</span>} mobileCta="Ver detalhes">
        <p className="text-[0.98rem] text-ink-muted">O guia ainda não abriu novos horários para esta experiência. Salve nos favoritos para lembrar de voltar.</p>
      </PanelFrame>
    );
  }

  const mobileSummary = session ? (
    <>
      <span className="block font-serif text-lg font-bold leading-tight text-forest-900">{formatCents(quoteData?.available ? quoteData.totalCents : session.priceCents * participants)}</span>
      <span className="block truncate text-[0.88rem] text-ink-muted">
        {formatDate(session.startsAt, "d MMM 'às' HH:mm")} · {participants} {participants === 1 ? "pessoa" : "pessoas"}
      </span>
    </>
  ) : (
    <>
      <span className="block text-[0.85rem] text-ink-muted">a partir de</span>
      <span className="block font-serif text-lg font-bold leading-tight text-forest-900">{formatCents(experience.pricePerPersonCents)} / pessoa</span>
    </>
  );

  return (
    <PanelFrame title="Garanta seu lugar" priceLabel={priceLabel} mobileSummary={mobileSummary} mobileCta={session ? "Revisar e reservar" : "Escolher horário"}>
      <div className="flex flex-col gap-2">
        <span className="text-[0.98rem] font-semibold text-forest-900">Dia</span>
        <div className="flex justify-center rounded-field border border-cream-500 bg-cream-50 p-2">
          <Calendar
            mode="single"
            selected={activeDay ? parseISO(activeDay) : undefined}
            defaultMonth={activeDay ? parseISO(activeDay) : undefined}
            startMonth={startOfDay(new Date())}
            onSelect={(next) => {
              if (!next) return;
              setError(null);
              update({ day: toIsoDate(next), session: null });
            }}
            disabled={(date) => !openDays.some((day) => isSameDay(day, date))}
            modifiers={{ hasSession: openDays }}
            modifiersClassNames={{ hasSession: "[&>button]:font-semibold [&:not([aria-selected=true])>button]:bg-moss-100 [&:not([aria-selected=true])>button]:text-forest-900" }}
          />
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[0.98rem] font-semibold text-forest-900">
          {activeDay ? `Horários em ${formatDate(activeDay, "d 'de' MMMM")}` : "Horários"}
        </legend>
        {daySessions.length === 0 ? (
          <p className="text-[0.95rem] text-ink-muted">Escolha um dia marcado no calendário para ver os horários.</p>
        ) : (
          <div role="radiogroup" aria-label="Horário" className="grid grid-cols-2 gap-2">
            {daySessions.map((entry) => {
              const selected = entry.id === session?.id;
              const full = entry.seatsLeft <= 0;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={full}
                  onClick={() => {
                    setError(null);
                    update({ session: entry.id, day: null, participants: Math.min(participants, entry.seatsLeft) });
                  }}
                  className={cn(
                    "flex flex-col items-start gap-0.5 rounded-field border px-3 py-2.5 text-left transition-[border-color,background-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-50",
                    selected ? "border-terracotta-600 bg-orange-100/45 shadow-[inset_0_0_0_1px_var(--color-terracotta-600)]" : "border-cream-500 bg-cream-50 hover:border-cream-600",
                  )}
                >
                  <span className="flex items-center gap-1.5 font-semibold tabular-nums text-forest-900">
                    <Clock aria-hidden="true" className="size-4 text-ink-muted" />
                    {formatDate(entry.startsAt, "HH:mm")}
                  </span>
                  <span className={cn("text-[0.85rem]", entry.seatsLeft <= 3 && !full ? "font-semibold text-terracotta-700" : "text-ink-muted")}>
                    {full ? "Esgotado" : entry.seatsLeft === 1 ? "Última vaga" : `${entry.seatsLeft} vagas`}
                  </span>
                  <span className="text-[0.85rem] tabular-nums text-ink-muted">{formatCents(entry.priceCents)} / pessoa</span>
                </button>
              );
            })}
          </div>
        )}
      </fieldset>

      <div className="rounded-field border border-cream-500 bg-cream-50 px-4 py-3">
        <CountStepper
          id="booking-participants"
          label="Participantes"
          hint={session ? `${session.seatsLeft} ${session.seatsLeft === 1 ? "vaga disponível" : "vagas disponíveis"} neste horário` : `Grupo de até ${experience.maxCapacity} pessoas`}
          value={participants}
          min={1}
          max={maxParticipants}
          onChange={(value) => update({ participants: value })}
        />
      </div>

      {request ? (
        <>
          <CouponField id="booking-coupon" value={coupon} applied={quoteData?.couponApplied} error={quoteData?.couponError} onApply={(code) => update({ coupon: code || null })} />
          {quote.isError && !quoteData ? (
            <FormAlert message={bookingErrorMessage(quote.error)} />
          ) : unavailable ? (
            <FormAlert message="Esse horário não tem vagas para todo o grupo. Reduza o número de pessoas ou escolha outro horário." />
          ) : (
            <QuoteSummary quote={quoteData} loading={quote.isFetching || stale} stale={stale && Boolean(quoteData)} policy={experience.cancellationPolicy} />
          )}
        </>
      ) : (
        <p className="flex items-start gap-2 rounded-field bg-cream-200/70 px-4 py-3 text-[0.95rem] text-ink-soft">
          <Users aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-terracotta-700" />
          Escolha um horário para ver o valor do grupo.
        </p>
      )}

      <FormAlert message={error} />
      <ReserveButton
        anonymous={anonymous}
        pending={pending}
        disabled={anonymous ? !request || unavailable : !canReserve}
        onClick={() => {
          if (request) reserve(request, () => router.refresh());
        }}
      />
    </PanelFrame>
  );
}

function PanelFallback() {
  return (
    <div className="hidden lg:block">
      <div className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-6">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-16 w-full rounded-field" />
        <Skeleton className="h-12 w-full rounded-field" />
        <Skeleton className="h-24 w-full rounded-field" />
        <Skeleton className="h-13 w-full rounded-pill" />
      </div>
    </div>
  );
}

export function AccommodationBookingPanel({ accommodation }: { accommodation: AccommodationDetail }) {
  return (
    <Suspense fallback={<PanelFallback />}>
      <AccommodationBookingInner accommodation={accommodation} />
    </Suspense>
  );
}

export function ExperienceBookingPanel({ experience }: { experience: ExperienceDetail }) {
  return (
    <Suspense fallback={<PanelFallback />}>
      <ExperienceBookingInner experience={experience} />
    </Suspense>
  );
}
