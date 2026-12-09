"use client";

import { sessionStatuses, type PartnerSession, type SessionStatus } from "@viajar/contracts";
import { addMonths, endOfMonth, format, parseISO, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarPlus, ChevronLeft, ChevronRight, Pencil, Plus, Users, XCircle } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { ConfirmDialog } from "@/components/partner/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useExperienceQuery } from "@/features/partner-listings/hooks";
import { EditorError, EditorSkeleton } from "@/features/partner-listings/components/editor-states";
import { ExperienceBreadcrumb, experienceSubnav } from "@/features/partner-listings/components/experience-editor";
import { ListingSubnav } from "@/features/partner-listings/components/listing-subnav";
import { monthFromParam } from "@/features/partner-listings/components/availability-calendar";
import { errorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { formatCents, pluralize, toIsoDate } from "@/lib/format";
import { useCancelSessionMutation, useSessionsQuery } from "../hooks";
import { ParticipantsSheet } from "./participants-sheet";
import { BulkSessionsDialog, CreateSessionDialog, EditSessionDialog } from "./session-dialogs";

type StatusFilter = SessionStatus | "all";

function readStatus(value: string | null): StatusFilter {
  if (value === "all") return "all";
  return (sessionStatuses as readonly string[]).includes(value ?? "") ? (value as SessionStatus) : "open";
}

function groupByDay(sessions: PartnerSession[]): Array<{ day: string; sessions: PartnerSession[] }> {
  const groups = new Map<string, PartnerSession[]>();
  for (const session of sessions) {
    const day = toIsoDate(parseISO(session.startsAt));
    groups.set(day, [...(groups.get(day) ?? []), session]);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, items]) => ({ day, sessions: items.sort((a, b) => a.startsAt.localeCompare(b.startsAt)) }));
}

function SessionRow({
  session,
  past,
  onParticipants,
  onEdit,
  onCancel,
}: {
  session: PartnerSession;
  past: boolean;
  onParticipants: () => void;
  onEdit: () => void;
  onCancel: () => void;
}) {
  const cancelled = session.status === "cancelled";
  const ratio = session.capacity > 0 ? session.reservedSeats / session.capacity : 0;
  const time = `${format(parseISO(session.startsAt), "HH:mm")} – ${format(parseISO(session.endsAt), "HH:mm")}`;
  return (
    <li className={cn("flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-5", cancelled && "bg-cream-200/50")}>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className={cn("w-28 shrink-0 font-serif text-lg font-bold tabular-nums", cancelled ? "text-ink-muted line-through" : "text-forest-900")}>{time}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between gap-3 text-[0.93rem]">
            <span className="text-ink-soft">
              <strong className="font-semibold text-forest-900">{session.reservedSeats}</strong> de {session.capacity} vagas
            </span>
            <span className="font-semibold tabular-nums text-forest-900">
              {formatCents(session.effectivePriceCents)}
              {session.priceCents !== null ? <span className="ml-1 text-[0.82rem] font-medium text-terracotta-700">especial</span> : null}
            </span>
          </div>
          <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-pill bg-cream-300">
            <span className={cn("block h-full rounded-pill", ratio >= 1 ? "bg-terracotta-600" : "bg-moss-600")} style={{ width: `${Math.min(ratio * 100, 100)}%` }} />
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {cancelled ? <Badge tone="danger">Cancelada</Badge> : ratio >= 1 ? <Badge tone="warning">Lotada</Badge> : past ? <Badge tone="neutral">Realizada</Badge> : null}
        <Button variant="paper" size="sm" onClick={onParticipants} aria-label={`Participantes da sessão das ${time}`}>
          <Users aria-hidden="true" />
          Participantes
        </Button>
        {!cancelled && !past ? (
          <>
            <IconButton label={`Editar sessão das ${time}`} size="sm" onClick={onEdit}>
              <Pencil aria-hidden="true" />
            </IconButton>
            <IconButton label={`Cancelar sessão das ${time}`} size="sm" onClick={onCancel}>
              <XCircle aria-hidden="true" />
            </IconButton>
          </>
        ) : null}
      </div>
    </li>
  );
}

export function SessionsScreen({ experienceId }: { experienceId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [now] = useState(() => new Date());
  const month = monthFromParam(searchParams.get("mes"), now);
  const status = readStatus(searchParams.get("status"));
  const experienceQuery = useExperienceQuery(experienceId);
  const sessionsQuery = useSessionsQuery(experienceId, {
    from: toIsoDate(startOfMonth(month)),
    to: toIsoDate(endOfMonth(month)),
    status: status === "all" ? undefined : status,
  });
  const cancel = useCancelSessionMutation(experienceId);
  const [createOpen, setCreateOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editing, setEditing] = useState<PartnerSession | null>(null);
  const [participantsOf, setParticipantsOf] = useState<PartnerSession | null>(null);
  const [toCancel, setToCancel] = useState<PartnerSession | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const setParams = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  if (experienceQuery.isPending) return <EditorSkeleton />;
  if (experienceQuery.isError) {
    return <EditorError error={experienceQuery.error} onRetry={() => void experienceQuery.refetch()} retrying={experienceQuery.isFetching} listHref="/parceiro/experiencias" noun="Experiência" />;
  }
  const experience = experienceQuery.data;
  const sessions = sessionsQuery.data?.data ?? [];
  const groups = groupByDay(sessions);
  const totalSeats = sessions.filter((session) => session.status === "open").reduce((sum, session) => sum + session.reservedSeats, 0);

  let body;
  if (sessionsQuery.isError && !sessionsQuery.data) {
    body = <QueryError error={sessionsQuery.error} onRetry={() => void sessionsQuery.refetch()} retrying={sessionsQuery.isFetching} />;
  } else if (sessionsQuery.isPending) {
    body = (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-28 rounded-card" />
        ))}
      </div>
    );
  } else if (groups.length === 0) {
    const filtered = status !== "open";
    body = (
      <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
        <EmptyState
          art="compass"
          title={filtered ? "Nenhuma sessão com este filtro" : "Nenhuma sessão neste mês"}
          description={filtered ? "Troque o filtro ou o mês para ver outras sessões." : "Crie sessões avulsas ou gere várias de uma vez para os dias e horários em que o passeio acontece."}
          action={
            filtered ? (
              <Button variant="paper" onClick={() => setParams({ status: null })}>
                Ver sessões abertas
              </Button>
            ) : (
              <>
                <Button onClick={() => setBulkOpen(true)}>
                  <CalendarPlus aria-hidden="true" />
                  Criar várias sessões
                </Button>
                <Button variant="paper" onClick={() => setCreateOpen(true)}>
                  Nova sessão avulsa
                </Button>
              </>
            )
          }
        />
      </div>
    );
  } else {
    body = (
      <ol className="flex flex-col gap-4" aria-busy={sessionsQuery.isFetching || undefined}>
        {groups.map((group) => {
          const date = parseISO(group.day);
          const past = group.day < toIsoDate(now);
          return (
            <li key={group.day} className="overflow-hidden rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]">
              <h3 className="flex items-baseline gap-3 border-b border-cream-500 bg-cream-200/70 px-4 py-2.5">
                <span className="font-serif text-2xl font-bold tabular-nums text-forest-900">{format(date, "dd")}</span>
                <span className="inline-block font-semibold first-letter:uppercase text-ink-soft">{format(date, "EEEE, d 'de' MMMM", { locale: ptBR })}</span>
              </h3>
              <ul className="divide-y divide-cream-300">
                {group.sessions.map((session) => (
                  <SessionRow
                    key={session.id}
                    session={session}
                    past={past || parseISO(session.startsAt) < now}
                    onParticipants={() => setParticipantsOf(session)}
                    onEdit={() => setEditing(session)}
                    onCancel={() => {
                      setCancelError(null);
                      setToCancel(session);
                    }}
                  />
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        breadcrumb={<ExperienceBreadcrumb name={experience.name} id={experience.id} />}
        title="Sessões e participantes"
        description={`Datas e horários de ${experience.name}. Cada sessão tem vagas próprias; o máximo é ${experience.maxCapacity} por sessão.`}
        actions={
          <>
            <Button onClick={() => setBulkOpen(true)}>
              <CalendarPlus aria-hidden="true" />
              Criar várias
            </Button>
            <Button variant="paper" onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden="true" />
              Nova sessão
            </Button>
          </>
        }
      />
      <ListingSubnav items={experienceSubnav(experience)} active="sessoes" label="Seções da experiência" />
      <div className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-4 shadow-[var(--shadow-paper)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <IconButton label="Mês anterior" variant="paper" size="sm" onClick={() => setParams({ mes: format(addMonths(month, -1), "yyyy-MM") })}>
            <ChevronLeft aria-hidden="true" />
          </IconButton>
          <div className="min-w-44 text-center">
            <h2 className="font-serif text-xl font-bold first-letter:uppercase text-forest-900" aria-live="polite">
              {format(month, "MMMM 'de' yyyy", { locale: ptBR })}
            </h2>
            {sessionsQuery.data ? (
              <p className="text-[0.9rem] text-ink-muted">
                {pluralize(sessions.length, "sessão", "sessões")} · {pluralize(totalSeats, "vaga reservada", "vagas reservadas")}
              </p>
            ) : null}
          </div>
          <IconButton label="Próximo mês" variant="paper" size="sm" onClick={() => setParams({ mes: format(addMonths(month, 1), "yyyy-MM") })}>
            <ChevronRight aria-hidden="true" />
          </IconButton>
        </div>
        <Tabs value={status} onValueChange={(next) => setParams({ status: next === "open" ? null : next })} className="w-full sm:w-auto">
          <TabsList aria-label="Filtrar sessões" className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
            <TabsTrigger value="open" className="px-2 sm:px-4">Abertas</TabsTrigger>
            <TabsTrigger value="cancelled" className="px-2 sm:px-4">Canceladas</TabsTrigger>
            <TabsTrigger value="all" className="px-2 sm:px-4">Todas</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      {body}
      <CreateSessionDialog experience={experience} open={createOpen} onOpenChange={setCreateOpen} />
      <BulkSessionsDialog experience={experience} open={bulkOpen} onOpenChange={setBulkOpen} />
      <EditSessionDialog experience={experience} session={editing} onOpenChange={(open) => !open && setEditing(null)} />
      <ParticipantsSheet experience={experience} session={participantsOf} onOpenChange={(open) => !open && setParticipantsOf(null)} />
      <ConfirmDialog
        open={Boolean(toCancel)}
        onOpenChange={(open) => !open && setToCancel(null)}
        title="Cancelar esta sessão?"
        description={
          toCancel && toCancel.reservedSeats > 0
            ? `Esta sessão tem ${pluralize(toCancel.reservedSeats, "vaga reservada", "vagas reservadas")}. Cancele as reservas em Reservas antes de cancelar a sessão.`
            : "A sessão sai do calendário público e ninguém mais consegue reservá-la."
        }
        confirmLabel="Cancelar sessão"
        pendingLabel="Cancelando…"
        tone="danger"
        pending={cancel.isPending}
        onConfirm={() => {
          if (!toCancel) return;
          setCancelError(null);
          cancel.mutate(toCancel.id, {
            onSuccess: () => {
              toast.success("Sessão cancelada.");
              setToCancel(null);
            },
            onError: (error) => setCancelError(errorMessage(error)),
          });
        }}
      >
        {cancelError ? (
          <p role="alert" className="rounded-field border border-danger-600/40 bg-danger-100 px-4 py-3 font-medium text-danger-700">
            {cancelError}
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
