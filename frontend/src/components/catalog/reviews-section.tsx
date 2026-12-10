"use client";

import type { RatingSummary, ReviewSort } from "@viajar/contracts";
import { reviewSorts } from "@viajar/contracts";
import { MessageSquareQuote } from "lucide-react";
import { useState } from "react";
import { AnimatedList } from "@/components/motion/animated-list";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatLongDate, pluralize } from "@/lib/format";
import { useListingReviewsQuery } from "@/features/catalog/hooks";
import type { ReviewTarget } from "@/features/catalog/keys";
import { useSession } from "@/features/auth/session-context";
import { ReportReviewDialog } from "./report-review-dialog";

const sortLabels: Record<ReviewSort, string> = {
  recent: "Mais recentes",
  rating_desc: "Notas mais altas",
  rating_asc: "Notas mais baixas",
};

const ratingFormatter = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function ratingWord(average: number): string {
  if (average >= 4.7) return "Excepcional";
  if (average >= 4.2) return "Muito bom";
  if (average >= 3.5) return "Bom";
  if (average >= 2.5) return "Regular";
  return "Abaixo do esperado";
}

interface ReviewsSectionProps {
  target: ReviewTarget;
  listingId: string;
  rating: RatingSummary;
}

export function ReviewsSection({ target, listingId, rating }: ReviewsSectionProps) {
  const [sort, setSort] = useState<ReviewSort>("recent");
  const [page, setPage] = useState(1);
  const reviews = useListingReviewsQuery(target, listingId, { sort, page, pageSize: 5 });
  const { isAuthenticated: authenticated } = useSession();

  return (
    <section aria-labelledby="reviews-title" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          {rating.count > 0 ? (
            <div className="relief-forest grid size-20 shrink-0 place-items-center rounded-full text-cream-100 shadow-[0_4px_10px_rgb(6_40_31/0.35)]">
              <span className="font-display text-[1.9rem] leading-none">{ratingFormatter.format(rating.average)}</span>
            </div>
          ) : null}
          <div className="flex flex-col gap-1">
            <h2 id="reviews-title" className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] leading-tight text-forest-900">
              Avaliações
            </h2>
            {rating.count > 0 ? (
              <p className="flex flex-wrap items-center gap-2 text-ink-soft">
                <RatingStars value={rating.average} showValue={false} size="md" />
                <span className="font-semibold text-forest-900">{ratingWord(rating.average)}</span>
                <span className="text-ink-muted">· {pluralize(rating.count, "avaliação verificada", "avaliações verificadas")}</span>
              </p>
            ) : (
              <p className="text-ink-muted">Só quem concluiu a reserva pode avaliar.</p>
            )}
          </div>
        </div>
        {rating.count > 1 ? (
          <Select
            value={sort}
            onValueChange={(value) => {
              setSort(value as ReviewSort);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Ordenar avaliações" className="h-11 w-[13rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {reviewSorts.map((value) => (
                <SelectItem key={value} value={value}>
                  {sortLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      {reviews.isPending ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="flex gap-4 rounded-card border border-cream-500/70 bg-cream-50 p-5">
              <Skeleton className="size-11 rounded-full" />
              <SkeletonText lines={3} className="flex-1" />
            </div>
          ))}
        </div>
      ) : reviews.isError ? (
        <QueryError error={reviews.error} onRetry={() => reviews.refetch()} retrying={reviews.isFetching} compact />
      ) : reviews.data.data.length === 0 ? (
        <EmptyState
          art="gralha"
          compact
          title="Ainda sem avaliações"
          description="A primeira avaliação aparece aqui assim que um viajante concluir a reserva e contar como foi."
        />
      ) : (
        <div className={cn("flex flex-col gap-4 transition-opacity", reviews.isFetching && "opacity-60")}>
          <AnimatedList
            items={reviews.data.data}
            getKey={(review) => review.id}
            className="flex flex-col gap-4"
            renderItem={(review) => (
              <article className="paper-light rounded-card border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
                <header className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={review.author.name} src={review.author.avatarUrl} />
                    <div className="flex flex-col leading-tight">
                      <span className="font-semibold text-forest-900">{review.author.name}</span>
                      <time dateTime={review.createdAt} className="text-[0.88rem] text-ink-muted">
                        {formatLongDate(review.createdAt)}
                      </time>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <RatingStars value={review.rating} showValue={false} />
                    {authenticated ? <ReportReviewDialog reviewId={review.id} authorName={review.author.name} /> : null}
                  </div>
                </header>
                {review.title ? <h3 className="mt-3 font-serif text-[1.15rem] font-bold text-forest-900">{review.title}</h3> : null}
                <p className="mt-1.5 whitespace-pre-line leading-relaxed text-ink-soft">{review.comment}</p>
                {review.partnerReply ? (
                  <div className="mt-4 flex gap-3 rounded-sm border-l-4 border-moss-600 bg-moss-100/60 px-4 py-3">
                    <MessageSquareQuote aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-moss-700" />
                    <div>
                      <p className="text-[0.9rem] font-semibold text-moss-800">Resposta do anfitrião</p>
                      <p className="text-[0.98rem] text-ink-soft">{review.partnerReply}</p>
                    </div>
                  </div>
                ) : null}
              </article>
            )}
          />
          <Pagination page={page} totalPages={reviews.data.meta.totalPages} onPageChange={setPage} label="Páginas de avaliações" />
        </div>
      )}
    </section>
  );
}
