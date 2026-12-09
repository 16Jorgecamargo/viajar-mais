"use client";

import type { PublicSession } from "@viajar/contracts";
import { format, parseISO, startOfMonth } from "date-fns";
import { Check, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useUrlPatch } from "@/components/catalog/use-url-patch";
import { AnimatedList } from "@/components/motion/animated-list";
import { Calendar } from "@/components/ui/calendar";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { formatCents, formatDate } from "@/lib/format";

function CalendarChevron({ orientation }: { orientation?: "left" | "right" | "up" | "down" }) {
  return orientation === "left" ? <ChevronLeft aria-hidden="true" className="size-5" /> : <ChevronRight aria-hidden="true" className="size-5" />;
}

function dayKey(session: PublicSession): string {
  return format(parseISO(session.startsAt), "yyyy-MM-dd");
}

function timeOf(value: string): string {
  return format(parseISO(value), "HH:mm");
}

export function SessionsCalendar({ sessions: allSessions }: { sessions: PublicSession[] }) {
  const searchParams = useSearchParams();
  const patch = useUrlPatch();
  const [openedAt] = useState(() => Date.now());
  const sessions = useMemo(
    () => allSessions.filter((session) => Date.parse(session.startsAt) > openedAt).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [allSessions, openedAt],
  );
  const byDay = useMemo(() => {
    const map = new Map<string, PublicSession[]>();
    for (const session of sessions) map.set(dayKey(session), [...(map.get(dayKey(session)) ?? []), session]);
    return map;
  }, [sessions]);
  const openDays = useMemo(() => [...byDay.entries()].filter(([, list]) => list.some((session) => session.seatsLeft > 0)).map(([key]) => parseISO(key)), [byDay]);
  const fullDays = useMemo(() => [...byDay.entries()].filter(([, list]) => list.every((session) => session.seatsLeft === 0)).map(([key]) => parseISO(key)), [byDay]);
  const selectedSessionId = searchParams.get("session");
  const selectedSession = sessions.find((session) => session.id === selectedSessionId);
  const dayParam = searchParams.get("day");
  const firstOpen = sessions.find((session) => session.seatsLeft > 0);
  const activeKey = selectedSession ? dayKey(selectedSession) : dayParam && byDay.has(dayParam) ? dayParam : firstOpen ? dayKey(firstOpen) : undefined;
  const activeDate = activeKey ? parseISO(activeKey) : undefined;
  const [month, setMonth] = useState<Date>(() => startOfMonth(activeDate ?? new Date()));
  const daySessions = activeKey ? (byDay.get(activeKey) ?? []) : [];

  if (sessions.length === 0) {
    return (
      <EmptyState
        compact
        art="compass"
        title="Nenhuma saída marcada por enquanto"
        description="O guia ainda não abriu datas para os próximos dias. Salve nos favoritos para voltar depois."
      />
    );
  }

  return (
    <div className="paper-light grid gap-6 rounded-card border border-cream-500/80 p-4 shadow-[var(--shadow-paper)] sm:p-6 xl:grid-cols-[auto_minmax(0,1fr)]">
      <div className="flex justify-center">
        <Calendar
          mode="single"
          selected={activeDate}
          onSelect={(date) => {
            if (date) patch({ day: format(date, "yyyy-MM-dd"), session: null });
          }}
          month={month}
          onMonthChange={setMonth}
          disabled={(date) => !byDay.has(format(date, "yyyy-MM-dd"))}
          modifiers={{ open: openDays, full: fullDays }}
          modifiersClassNames={{
            open: "[&:not([aria-selected=true])>button]:bg-moss-100 [&>button]:font-semibold [&:not([aria-selected=true])>button]:text-moss-800",
            full: "[&:not([aria-selected=true])>button]:bg-cream-300 [&>button]:text-ink-muted",
          }}
          components={{ Chevron: CalendarChevron }}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <h3 className="font-serif text-[1.2rem] font-bold text-forest-900 first-letter:uppercase" aria-live="polite">
          {activeDate ? formatDate(activeDate, "EEEE, d 'de' MMMM") : "Escolha um dia"}
        </h3>
        {daySessions.length === 0 ? (
          <p className="text-ink-muted">Dias em verde têm saídas com vagas.</p>
        ) : (
          <AnimatedList
            items={daySessions}
            getKey={(session) => session.id}
            className="flex flex-col gap-2.5"
            renderItem={(session) => {
              const soldOut = session.seatsLeft === 0;
              const chosen = session.id === selectedSessionId;
              const fill = session.capacity > 0 ? ((session.capacity - session.seatsLeft) / session.capacity) * 100 : 100;
              return (
                <div
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-3 rounded-sm border px-4 py-3 transition-colors",
                    chosen ? "border-terracotta-700 bg-orange-100/70" : "border-cream-500/80 bg-cream-50",
                    soldOut && "opacity-70",
                  )}
                >
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <p className="inline-flex items-center gap-2 font-semibold text-forest-900">
                      <Clock3 aria-hidden="true" className="size-4 text-moss-700" />
                      {timeOf(session.startsAt)} às {timeOf(session.endsAt)}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-24 overflow-hidden rounded-pill bg-cream-300" aria-hidden="true">
                        <span className={cn("block h-full rounded-pill", soldOut ? "bg-ink-muted" : session.seatsLeft <= 3 ? "bg-terracotta-700" : "bg-moss-600")} style={{ width: `${fill}%` }} />
                      </span>
                      <span className={cn("text-[0.9rem]", soldOut ? "text-ink-muted" : session.seatsLeft <= 3 ? "font-semibold text-terracotta-800" : "text-ink-soft")}>
                        {soldOut ? "Esgotada" : session.seatsLeft === 1 ? "Última vaga" : `${session.seatsLeft} vagas de ${session.capacity}`}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-serif text-[1.15rem] font-bold text-terracotta-800">
                      {formatCents(session.priceCents)}
                      <span className="ml-1 font-sans text-[0.85rem] font-normal text-ink-muted">/ pessoa</span>
                    </span>
                    <button
                      type="button"
                      disabled={soldOut}
                      aria-pressed={chosen}
                      onClick={() => patch({ session: session.id, day: dayKey(session) })}
                      className={cn(
                        "inline-flex h-10 items-center gap-1.5 rounded-pill px-4 text-[0.95rem] font-medium transition-colors disabled:pointer-events-none",
                        chosen ? "relief-forest text-cream-100" : "border border-forest-900/30 text-forest-900 hover:bg-forest-900/8",
                      )}
                    >
                      {chosen ? <Check aria-hidden="true" className="size-4" /> : null}
                      {soldOut ? "Sem vagas" : chosen ? "Escolhida" : "Escolher"}
                    </button>
                  </div>
                </div>
              );
            }}
          />
        )}
        <p className="text-[0.88rem] text-ink-muted">Ao escolher um horário, ele já aparece no painel de reserva.</p>
      </div>
    </div>
  );
}
