"use client";

import Link from "next/link";
import { AnimatedList } from "@/components/motion/animated-list";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { readPageParam, useQueryState } from "@/lib/use-query-state";
import { usePublicItinerariesQuery } from "../hooks";
import { JournalCard } from "./journal-card";

export function JournalList() {
  const { searchParams, setParams } = useQueryState();
  const page = readPageParam(searchParams.get("pagina"));
  const itineraries = usePublicItinerariesQuery(page);

  if (itineraries.isPending) {
    return (
      <div className="mx-auto grid max-w-7xl gap-6 px-5 pb-20 sm:grid-cols-2 sm:px-8 lg:grid-cols-3" aria-busy="true">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-56 rounded-card" />
        ))}
      </div>
    );
  }
  if (itineraries.isError) {
    return <QueryError className="px-5 pb-20" error={itineraries.error} onRetry={() => itineraries.refetch()} retrying={itineraries.isFetching} />;
  }
  const items = itineraries.data.data;
  if (items.length === 0) {
    return (
      <div className="px-5 pb-20">
        <EmptyState
          art="train"
          title="Nenhum diário compartilhado ainda"
          description="Quando um viajante deixar o roteiro público, ele aparece aqui para inspirar a sua próxima viagem."
          action={
            <Link href="/explorar" className={buttonVariants({ variant: "primary" })}>
              Começar a explorar
            </Link>
          }
        />
      </div>
    );
  }
  const offset = (page - 1) * itineraries.data.meta.pageSize;
  return (
    <div className={cn("mx-auto flex max-w-7xl flex-col gap-8 px-5 pb-20 sm:px-8 transition-opacity", itineraries.isFetching && "opacity-60")}>
      <AnimatedList
        items={items.map((itinerary, index) => ({ itinerary, index: offset + index }))}
        getKey={(entry) => entry.itinerary.id}
        className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3"
        renderItem={(entry) => <JournalCard itinerary={entry.itinerary} index={entry.index} />}
      />
      <Pagination page={page} totalPages={itineraries.data.meta.totalPages} onPageChange={(next) => setParams({ pagina: next })} />
    </div>
  );
}
