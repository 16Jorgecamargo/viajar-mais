"use client";

import type { PartnerExperience, PartnerSession } from "@viajar/contracts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Phone, Printer } from "lucide-react";
import { Badge, reservationStatusMeta } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/query-error";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { pluralize } from "@/lib/format";
import { formatPhoneBR } from "@/lib/phone";
import type { ReservationStatus } from "@viajar/contracts";
import { useSessionParticipantsQuery } from "../hooks";

const printStyles = `@media print {
  body > *:not([data-print-root]) { display: none !important; }
  [data-print-root] { position: static !important; inset: auto !important; width: 100% !important; max-height: none !important; overflow: visible !important; box-shadow: none !important; border-radius: 0 !important; animation: none !important; transform: none !important; background: #fff !important; }
}`;

function statusLabel(status: string) {
  const meta = reservationStatusMeta[status as ReservationStatus];
  return meta ?? { label: status, tone: "neutral" as const };
}

export function ParticipantsSheet({ experience, session, onOpenChange }: { experience: PartnerExperience; session: PartnerSession | null; onOpenChange: (open: boolean) => void }) {
  const query = useSessionParticipantsQuery(experience.id, session?.id);
  const when = session ? format(parseISO(session.startsAt), "EEEE, d 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR }) : "";
  return (
    <Sheet open={Boolean(session)} onOpenChange={onOpenChange}>
      <SheetContent side="right" data-print-root="" className="w-[min(34rem,96vw)] overflow-y-auto">
        {session ? <style>{printStyles}</style> : null}
        <div className="flex min-h-full flex-col">
          <div className="border-b border-cream-500 bg-moss-100/70 px-6 pb-5 pt-8">
            <p className="text-[0.9rem] font-semibold text-moss-700">Lista de participantes</p>
            <SheetTitle className="mt-1 pr-8 font-serif text-[1.6rem] font-bold leading-tight text-forest-900">{experience.name}</SheetTitle>
            <SheetDescription className="mt-1 text-[1rem] text-ink-soft">{when}</SheetDescription>
            <p className="mt-1 text-[0.95rem] text-ink-muted">Ponto de encontro: {experience.meetingPoint}</p>
          </div>
          <div className="flex flex-1 flex-col gap-4 px-6 py-5">
            {query.isPending ? (
              <div className="flex flex-col gap-2" aria-busy="true">
                {[0, 1, 2].map((index) => (
                  <Skeleton key={index} className="h-16 rounded-field" />
                ))}
              </div>
            ) : query.isError ? (
              <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} compact />
            ) : query.data.data.length === 0 ? (
              <EmptyState compact title="Ninguém reservou ainda" description="Quando houver reservas confirmadas nesta sessão, os participantes aparecem aqui." />
            ) : (
              <>
                <p className="font-semibold text-forest-900">
                  {pluralize(query.data.totalParticipants, "participante", "participantes")} em {pluralize(query.data.data.length, "reserva", "reservas")} · {query.data.session.capacity} vagas
                </p>
                <table className="w-full border-collapse text-left text-[0.97rem]">
                  <caption className="sr-only">Participantes da sessão</caption>
                  <thead>
                    <tr className="border-b border-cream-500 text-[0.88rem] text-ink-muted">
                      <th scope="col" className="py-2 pr-3 font-semibold">Responsável</th>
                      <th scope="col" className="py-2 pr-3 text-center font-semibold">Pessoas</th>
                      <th scope="col" className="py-2 font-semibold">Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.data.map((participant) => {
                      const meta = statusLabel(participant.status);
                      return (
                        <tr key={participant.reservationId} className="border-b border-cream-300 align-top last:border-0">
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold text-forest-900">{participant.name}</p>
                            <p className="text-[0.88rem] text-ink-muted">{participant.reservationCode}</p>
                            {participant.phone ? (
                              <a href={`tel:${participant.phone.replace(/\D/g, "")}`} className="inline-flex items-center gap-1 text-[0.9rem] text-petrol-700">
                                <Phone aria-hidden="true" className="size-3" />
                                {formatPhoneBR(participant.phone)}
                              </a>
                            ) : null}
                          </td>
                          <td className="py-2.5 pr-3 text-center font-semibold tabular-nums">{participant.participants}</td>
                          <td className="py-2.5">
                            <Badge tone={meta.tone}>{meta.label}</Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            )}
          </div>
          <div className="sticky bottom-0 flex justify-end border-t border-cream-500 bg-cream-100/95 px-6 py-4 backdrop-blur-sm print:hidden">
            <Button variant="secondary" onClick={() => window.print()} disabled={!query.data || query.data.data.length === 0}>
              <Printer aria-hidden="true" />
              Imprimir lista
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
