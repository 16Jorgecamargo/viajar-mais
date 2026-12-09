"use client";

import type { PendingReview, ReviewView } from "@viajar/contracts";
import { BedDouble, MessageSquareReply, Tent } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMyReviewsQuery, usePendingReviewsQuery } from "@/features/reviews/hooks";
import { cn } from "@/lib/cn";
import { formatDate, formatLongDate, pluralize } from "@/lib/format";
import { readPageParam, useQueryState } from "@/lib/use-query-state";
import { ReviewForm } from "./review-form";

const PAGE_SIZE = 6;
type Tab = "para-avaliar" | "minhas";

function listingHref(kind: "lodging" | "experience", slug: string): string {
  return kind === "lodging" ? `/hospedagens/${slug}` : `/experiencias/${slug}`;
}

function KindIcon({ kind }: { kind: "lodging" | "experience" }) {
  const Icon = kind === "lodging" ? BedDouble : Tent;
  return <Icon aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />;
}

function PendingCard({ pending }: { pending: PendingReview }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="paper-light flex flex-col gap-4 rounded-card border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5 text-[0.88rem] text-ink-muted">
            <KindIcon kind={pending.listing.kind} />
            {pending.listing.kind === "lodging" ? "Hospedagem" : "Experiência"} · reserva{" "}
            <Link href={`/conta/reservas/${pending.reservationCode}`} className="font-semibold text-petrol-700 underline underline-offset-2">
              {pending.reservationCode}
            </Link>
          </span>
          <h3 className="font-serif text-[1.25rem] font-bold leading-tight text-forest-900">{pending.listing.name}</h3>
          {pending.completedAt ? <span className="text-[0.9rem] text-ink-muted">Concluída em {formatLongDate(pending.completedAt)}</span> : null}
        </div>
        {open ? null : (
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)} className="self-start">
            Avaliar agora
          </Button>
        )}
      </div>
      {open ? (
        <div className="border-t border-dashed border-cream-500 pt-4">
          <ReviewForm compact reservationCode={pending.reservationCode} listingName={pending.listing.name} />
        </div>
      ) : null}
    </li>
  );
}

function PendingList() {
  const pending = usePendingReviewsQuery();
  if (pending.isPending) {
    return (
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-28 w-full rounded-card" />
        <Skeleton className="h-28 w-full rounded-card" />
      </div>
    );
  }
  if (pending.isError) return <QueryError error={pending.error} onRetry={() => void pending.refetch()} retrying={pending.isFetching} />;
  if (pending.data.length === 0) {
    return (
      <EmptyState
        art="gralha"
        title="Nenhuma avaliação pendente"
        description="Quando uma estadia ou passeio terminar, ele aparece aqui para você contar como foi."
        action={
          <Link href="/conta/reservas" className={buttonVariants({ variant: "paper" })}>
            Ver minhas reservas
          </Link>
        }
      />
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {pending.data.map((item) => (
        <PendingCard key={item.reservationCode} pending={item} />
      ))}
    </ul>
  );
}

function ReviewCard({ review }: { review: ReviewView }) {
  return (
    <li className="paper-light flex flex-col gap-3 rounded-card border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <Link href={listingHref(review.listing.kind, review.listing.slug)} className="flex items-center gap-1.5 text-[0.92rem] font-semibold text-petrol-700 hover:underline">
            <KindIcon kind={review.listing.kind} />
            {review.listing.name}
          </Link>
          {review.title ? <h3 className="font-serif text-[1.2rem] font-bold leading-tight text-forest-900">{review.title}</h3> : null}
        </div>
        <div className="flex flex-col items-end gap-1">
          <RatingStars value={review.rating} />
          {review.status === "hidden" ? <Badge tone="warning">Oculta pela moderação</Badge> : null}
        </div>
      </div>
      <p className="whitespace-pre-line text-[1rem] leading-relaxed text-ink-soft">{review.comment}</p>
      <span className="text-[0.85rem] text-ink-muted">Publicada em {formatDate(review.createdAt, "d 'de' MMMM 'de' yyyy")}</span>
      {review.partnerReply ? (
        <div className="flex gap-3 rounded-field border-l-4 border-moss-600 bg-moss-100/60 px-4 py-3">
          <MessageSquareReply aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-moss-800" />
          <div className="flex flex-col gap-0.5">
            <span className="text-[0.9rem] font-semibold text-moss-800">
              Resposta do anfitrião{review.partnerRepliedAt ? ` · ${formatDate(review.partnerRepliedAt, "d 'de' MMM")}` : ""}
            </span>
            <p className="text-[0.97rem] text-ink-soft">{review.partnerReply}</p>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function MineList({ page, onPage }: { page: number; onPage: (page: number) => void }) {
  const query = useMyReviewsQuery({ page, pageSize: PAGE_SIZE });
  if (query.isPending) {
    return (
      <div className="flex flex-col gap-3" aria-hidden="true">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-card" />
        ))}
      </div>
    );
  }
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  const { data, meta } = query.data;
  if (data.length === 0 && page > 1) {
    return (
      <EmptyState
        compact
        title="Esta página ficou vazia"
        action={
          <Button variant="paper" onClick={() => onPage(1)}>
            Voltar para a primeira página
          </Button>
        }
      />
    );
  }
  if (data.length === 0) {
    return <EmptyState art="capybara" title="Você ainda não publicou avaliações" description="Suas opiniões ajudam outros viajantes e os anfitriões do Paraná." />;
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[0.95rem] text-ink-muted" aria-live="polite">
        {pluralize(meta.total, "avaliação publicada", "avaliações publicadas")}
      </p>
      <ul className={cn("flex flex-col gap-3", query.isFetching && "opacity-70")}>
        {data.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </ul>
      {meta.totalPages > 1 ? <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={onPage} label="Páginas de avaliações" /> : null}
    </div>
  );
}

export function MyReviews() {
  const { searchParams, setParams } = useQueryState();
  const tab: Tab = searchParams.get("aba") === "minhas" ? "minhas" : "para-avaliar";
  const page = readPageParam(searchParams.get("pagina"));
  const pending = usePendingReviewsQuery();
  const pendingCount = pending.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={tab} onValueChange={(value) => setParams({ aba: value === "minhas" ? "minhas" : null, pagina: null })}>
        <TabsList aria-label="Avaliações">
          <TabsTrigger value="para-avaliar">
            Para avaliar
            {pendingCount > 0 ? <span className="rounded-full bg-terracotta-600 px-1.5 text-[0.78rem] font-semibold text-white">{pendingCount}</span> : null}
          </TabsTrigger>
          <TabsTrigger value="minhas">Minhas avaliações</TabsTrigger>
        </TabsList>
      </Tabs>
      {tab === "para-avaliar" ? <PendingList /> : <MineList page={page} onPage={(target) => setParams({ pagina: target })} />}
    </div>
  );
}
