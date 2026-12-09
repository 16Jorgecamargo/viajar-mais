"use client";

import type { ItineraryListItem } from "@viajar/contracts";
import { CalendarRange, Globe2, Lock, MapPin, MoreVertical, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { artAssets } from "@/components/art/assets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteItineraryMutation, useItinerariesQuery } from "@/features/itineraries/hooks";
import { formatRelative, pluralize } from "@/lib/format";
import { CreateItineraryDialog } from "./create-itinerary-dialog";
import { itineraryPeriodLabel } from "./itinerary-format";

const PAGE_SIZE = 9;

export function ItineraryListSkeleton() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Carregando roteiros">
      {Array.from({ length: 3 }, (_, index) => (
        <li key={index} className="paper-light flex flex-col gap-3 rounded-card border border-cream-500/80 p-5">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="mt-4 h-4 w-2/3" />
        </li>
      ))}
    </ul>
  );
}

function ItineraryCard({ itinerary, onDelete }: { itinerary: ItineraryListItem; onDelete: () => void }) {
  const isPublic = itinerary.visibility === "public";
  return (
    <li className="group relative">
      <article className="paper-light relative flex h-full flex-col gap-4 overflow-hidden rounded-card border border-cream-500/80 p-5 pr-14 shadow-[var(--shadow-paper)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
        <img src={artAssets.map} alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-8 w-40 rotate-[-8deg] opacity-[0.16] select-none" />
        <div className="flex flex-col gap-1.5">
          <Badge tone={isPublic ? "success" : "neutral"} className="self-start">
            {isPublic ? <Globe2 aria-hidden="true" /> : <Lock aria-hidden="true" />}
            {isPublic ? "Público" : "Privado"}
          </Badge>
          <h2 className="font-serif text-[1.35rem] font-bold leading-tight text-forest-900">
            <Link href={`/conta/roteiros/${itinerary.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-card focus-visible:after:outline-3 focus-visible:after:outline-petrol-700">
              {itinerary.title}
            </Link>
          </h2>
        </div>
        <dl className="relative flex flex-col gap-1.5 text-[0.95rem] text-ink-soft">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Período</dt>
            <CalendarRange aria-hidden="true" className="size-4 shrink-0 text-terracotta-700" />
            <dd>{itineraryPeriodLabel(itinerary.startDate, itinerary.endDate)}</dd>
          </div>
          {itinerary.destination ? (
            <div className="flex items-center gap-2">
              <dt className="sr-only">Destino</dt>
              <MapPin aria-hidden="true" className="size-4 shrink-0 text-terracotta-700" />
              <dd>{itinerary.destination.name}</dd>
            </div>
          ) : null}
        </dl>
        <p className="relative mt-auto border-t border-dashed border-cream-500 pt-3 text-[0.9rem] text-ink-muted">
          {pluralize(itinerary.dayCount, "dia", "dias")} · {pluralize(itinerary.itemCount, "atividade", "atividades")} · atualizado {formatRelative(itinerary.updatedAt)}
        </p>
      </article>
      <div className="absolute right-3 top-3 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={`Ações do roteiro ${itinerary.title}`} className="inline-flex size-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-forest-900/8 hover:text-forest-900">
              <MoreVertical aria-hidden="true" className="size-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem tone="danger" onSelect={onDelete}>
              <Trash2 aria-hidden="true" />
              Excluir roteiro
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}

export function ItineraryList() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const page = Math.max(1, Number.parseInt(searchParams.get("pagina") ?? "1", 10) || 1);
  const query = useItinerariesQuery({ page, pageSize: PAGE_SIZE });
  const deleteMutation = useDeleteItineraryMutation();
  const [pendingDelete, setPendingDelete] = useState<ItineraryListItem | null>(null);

  function hrefFor(target: number) {
    const next = new URLSearchParams(searchParams.toString());
    if (target <= 1) next.delete("pagina");
    else next.set("pagina", String(target));
    const value = next.toString();
    return value ? `${pathname}?${value}` : pathname;
  }

  let content;
  if (query.isPending) content = <ItineraryListSkeleton />;
  else if (query.isError) content = <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  else if (query.data.data.length === 0 && page > 1) {
    content = (
      <EmptyState
        art="compass"
        title="Esta página está vazia"
        description="Os roteiros mudaram de lugar. Volte para a primeira página."
        action={
          <Button variant="paper" onClick={() => router.push(hrefFor(1))}>
            Ir para a primeira página
          </Button>
        }
      />
    );
  } else if (query.data.data.length === 0) {
    content = (
      <EmptyState
        art="map"
        title="Nenhum roteiro por aqui ainda"
        description="Monte a viagem dia a dia com hospedagens, experiências e anotações. Você pode compartilhar o roteiro quando quiser."
        action={<CreateItineraryDialog triggerLabel="Criar meu primeiro roteiro" />}
      />
    );
  } else {
    content = (
      <div className="flex flex-col gap-6">
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {query.data.data.map((itinerary) => (
            <ItineraryCard key={itinerary.id} itinerary={itinerary} onDelete={() => setPendingDelete(itinerary)} />
          ))}
        </ul>
        <Pagination page={page} totalPages={query.data.meta.totalPages} hrefFor={hrefFor} label="Páginas de roteiros" />
      </div>
    );
  }

  return (
    <>
      {content}
      <Dialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir este roteiro?</DialogTitle>
            <DialogDescription>
              “{pendingDelete?.title}” e todas as atividades dele serão apagados. Suas reservas continuam valendo normalmente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Manter roteiro
            </Button>
            <Button
              variant="destructive"
              loading={deleteMutation.isPending}
              loadingText="Excluindo…"
              onClick={() => {
                if (!pendingDelete) return;
                deleteMutation.mutate(pendingDelete.id, { onSuccess: () => setPendingDelete(null) });
              }}
            >
              <Trash2 aria-hidden="true" />
              Excluir roteiro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
