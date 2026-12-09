"use client";

import type { ItineraryDay, ItineraryItem } from "@viajar/contracts";
import { ArrowLeft, CalendarRange, ChevronDown, Globe2, Lock, MapPin, Settings2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteItineraryItemMutation, useItineraryQuery } from "@/features/itineraries/hooks";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { pluralize } from "@/lib/format";
import { AddItemDialog } from "./add-item-dialog";
import { EditItemDialog } from "./edit-item-dialog";
import { ItineraryBoard } from "./itinerary-board";
import { itineraryPeriodLabel } from "./itinerary-format";
import { ItineraryDetailsForm, ItineraryShareCard } from "./itinerary-settings";
import { ItinerarySummaryPanel } from "./itinerary-summary-panel";

export function ItineraryEditorSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Carregando roteiro">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-5 w-1/3" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="paper-light flex flex-col gap-3 rounded-sheet border border-cream-500/80 p-5">
              <Skeleton className="h-12 w-1/2" />
              <Skeleton className="h-20 w-full rounded-field" />
              <Skeleton className="h-20 w-full rounded-field" />
            </div>
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-sheet lg:col-span-4" />
      </div>
    </div>
  );
}

const backLink = (
  <Link href="/conta/roteiros" className="inline-flex items-center gap-1.5 self-start rounded-xs text-[0.95rem] font-semibold text-petrol-700 hover:underline hover:underline-offset-4">
    <ArrowLeft aria-hidden="true" className="size-4" />
    Meus roteiros
  </Link>
);

export function ItineraryEditor({ id }: { id: string }) {
  const query = useItineraryQuery(id);
  const [addDay, setAddDay] = useState<ItineraryDay | null>(null);
  const [editItem, setEditItem] = useState<ItineraryItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<ItineraryItem | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const deleteMutation = useDeleteItineraryItemMutation(id);

  if (query.isPending) return <ItineraryEditorSkeleton />;
  if (query.isError) {
    if (isApiError(query.error) && (query.error.status === 404 || query.error.code === "VALIDATION_FAILED")) {
      return (
        <NotFoundState
          title="Roteiro não encontrado"
          description="Ele pode ter sido excluído ou o link está incompleto."
          action={
            <Link href="/conta/roteiros" className={buttonVariants({ variant: "primary" })}>
              Ver meus roteiros
            </Link>
          }
        />
      );
    }
    return <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }

  const itinerary = query.data;
  const itemCount = itinerary.days.reduce((total, day) => total + day.items.length, 0);
  const isPublic = itinerary.visibility === "public";

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-col gap-3">
        {backLink}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="font-serif text-[2rem] font-bold italic leading-tight text-forest-900 sm:text-[2.4rem]">{itinerary.title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.98rem] text-ink-soft">
              <span className="flex items-center gap-1.5">
                <CalendarRange aria-hidden="true" className="size-4 text-terracotta-700" />
                {itineraryPeriodLabel(itinerary.startDate, itinerary.endDate)}
              </span>
              {itinerary.destination ? (
                <span className="flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="size-4 text-terracotta-700" />
                  {itinerary.destination.name}
                </span>
              ) : null}
              <span>
                {pluralize(itinerary.days.length, "dia", "dias")} · {pluralize(itemCount, "atividade", "atividades")}
              </span>
              <Badge tone={isPublic ? "success" : "neutral"}>
                {isPublic ? <Globe2 aria-hidden="true" /> : <Lock aria-hidden="true" />}
                {isPublic ? "Público" : "Privado"}
              </Badge>
            </div>
          </div>
          <Button variant="paper" onClick={() => setDetailsOpen((open) => !open)} aria-expanded={detailsOpen} aria-controls="itinerary-details">
            <Settings2 aria-hidden="true" />
            Editar detalhes
            <ChevronDown aria-hidden="true" className={cn("transition-transform", detailsOpen && "rotate-180")} />
          </Button>
        </div>
        {itinerary.notes && !detailsOpen ? (
          <p className="max-w-3xl whitespace-pre-line rounded-field border-l-4 border-orange-300 bg-cream-50 px-4 py-3 text-[0.98rem] text-ink-soft">{itinerary.notes}</p>
        ) : null}
        <div id="itinerary-details" hidden={!detailsOpen} className="paper-light rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-6">
          {detailsOpen ? <ItineraryDetailsForm itinerary={itinerary} onSaved={() => setDetailsOpen(false)} /> : null}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-3 lg:col-span-8">
          <p className="text-[0.92rem] text-ink-muted">Arraste pela alça para reordenar ou trocar de dia. No celular, segure a alça por um instante ou use o menu da atividade.</p>
          <ItineraryBoard itinerary={itinerary} onAdd={setAddDay} onEdit={setEditItem} onDelete={setDeleteItem} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
          <ItineraryShareCard itinerary={itinerary} />
          <ItinerarySummaryPanel itineraryId={itinerary.id} />
        </div>
      </div>

      <AddItemDialog itineraryId={itinerary.id} days={itinerary.days} day={addDay} onOpenChange={(open) => !open && setAddDay(null)} />
      <EditItemDialog itineraryId={itinerary.id} item={editItem} onOpenChange={(open) => !open && setEditItem(null)} />
      <Dialog open={Boolean(deleteItem)} onOpenChange={(open) => !open && setDeleteItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover esta atividade?</DialogTitle>
            <DialogDescription>
              {deleteItem?.kind === "note" ? "A anotação será apagada." : `${deleteItem?.target?.name ?? "A atividade"} sai do roteiro.`}
              {deleteItem?.reservation ? " A reserva continua valendo, só deixa de aparecer aqui." : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteItem(null)}>
              Manter
            </Button>
            <Button
              variant="destructive"
              loading={deleteMutation.isPending}
              loadingText="Removendo…"
              onClick={() => {
                if (!deleteItem) return;
                deleteMutation.mutate({ dayId: deleteItem.dayId, itemId: deleteItem.id }, { onSuccess: () => setDeleteItem(null) });
              }}
            >
              <Trash2 aria-hidden="true" />
              Remover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
