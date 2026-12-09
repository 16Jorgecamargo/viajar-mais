"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { replyReviewSchema, type ReplyReviewInput, type ReviewView } from "@viajar/contracts";
import { BedDouble, MessageSquareReply, Tent } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { formatLongDate, formatRelative, pluralize } from "@/lib/format";
import { usePartnerReviewsQuery, useReplyReviewMutation } from "../hooks";

const PAGE_SIZE = 10;

function ReplyForm({ review, onDone }: { review: ReviewView; onDone: () => void }) {
  const reply = useReplyReviewMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ReplyReviewInput>({ resolver: zodResolver(replyReviewSchema), defaultValues: { reply: review.partnerReply ?? "" } });
  const submit = handleSubmit((values) => {
    setFormError(null);
    reply.mutate(
      { id: review.id, reply: values.reply },
      {
        onSuccess: () => {
          toast.success("Resposta publicada.");
          onDone();
        },
        onError: (error) => setFormError(applyApiError(error, setError, ["reply"])),
      },
    );
  });
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3 rounded-field border border-moss-600/40 bg-moss-100/40 p-4" aria-label={`Responder avaliação de ${review.author.name}`}>
      <FormAlert message={formError} />
      <FormField label="Sua resposta" error={errors.reply?.message} hint="Fica pública abaixo da avaliação. Agradeça e, se for o caso, conte o que foi feito.">
        {(field) => <Textarea {...field} {...register("reply")} rows={3} maxLength={1000} autoFocus />}
      </FormField>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onDone} disabled={reply.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={reply.isPending} loadingText="Publicando…">
          Publicar resposta
        </Button>
      </div>
    </form>
  );
}

function ReviewCard({ review }: { review: ReviewView }) {
  const [replying, setReplying] = useState(false);
  const Icon = review.listing.kind === "lodging" ? BedDouble : Tent;
  return (
    <li className="paper-light flex flex-col gap-4 rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)]">
      <div className="flex items-start gap-3">
        <Avatar name={review.author.name} src={review.author.avatarUrl} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="font-semibold text-forest-900">{review.author.name}</p>
            <RatingStars value={review.rating} showValue={false} />
            {review.status === "hidden" ? <Badge tone="neutral">Oculta pela moderação</Badge> : null}
          </div>
          <p className="inline-flex items-center gap-1.5 text-[0.92rem] text-ink-muted">
            <Icon aria-hidden="true" className="size-3.5 text-moss-700" />
            {review.listing.name} · <time dateTime={review.createdAt} title={formatLongDate(review.createdAt)}>{formatRelative(review.createdAt)}</time>
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {review.title ? <h3 className="font-serif text-lg font-bold text-forest-900">{review.title}</h3> : null}
        <p className="whitespace-pre-line text-ink">{review.comment}</p>
      </div>
      {review.partnerReply && !replying ? (
        <div className="ml-2 border-l-4 border-moss-600 pl-4">
          <p className="text-[0.88rem] font-semibold text-moss-700">
            Sua resposta{review.partnerRepliedAt ? ` · ${formatRelative(review.partnerRepliedAt)}` : ""}
          </p>
          <p className="whitespace-pre-line text-ink-soft">{review.partnerReply}</p>
        </div>
      ) : null}
      {replying ? (
        <ReplyForm review={review} onDone={() => setReplying(false)} />
      ) : (
        <Button variant={review.partnerReply ? "ghost" : "paper"} size="sm" className="self-start" onClick={() => setReplying(true)}>
          <MessageSquareReply aria-hidden="true" />
          {review.partnerReply ? "Editar resposta" : "Responder"}
        </Button>
      )}
    </li>
  );
}

export function ReviewsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const parsed = Number(searchParams.get("pagina"));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  const query = usePartnerReviewsQuery({ page, pageSize: PAGE_SIZE });

  if (query.isPending) {
    return (
      <ul className="flex flex-col gap-4" aria-busy="true">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-48 rounded-sheet" />
        ))}
      </ul>
    );
  }
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  const { data, meta } = query.data;
  if (data.length === 0) {
    return (
      <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
        <EmptyState
          art="gralha"
          title={page > 1 ? "Esta página ficou vazia" : "Nenhuma avaliação recebida"}
          description={page > 1 ? "Volte para a primeira página." : "Depois que uma reserva é concluída, o viajante pode avaliar. As avaliações aparecem aqui para você responder."}
          action={page > 1 ? <Button variant="paper" onClick={() => router.replace(pathname)}>Primeira página</Button> : undefined}
        />
      </div>
    );
  }
  const unanswered = data.filter((review) => !review.partnerReply).length;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[0.95rem] text-ink-muted">
        {pluralize(meta.total, "avaliação", "avaliações")} no total{unanswered > 0 ? ` · ${pluralize(unanswered, "sem resposta nesta página", "sem resposta nesta página")}` : ""}
      </p>
      <ul className="flex flex-col gap-4" aria-busy={query.isFetching || undefined}>
        {data.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </ul>
      {meta.totalPages > 1 ? (
        <Pagination page={page} totalPages={meta.totalPages} onPageChange={(next) => router.replace(next > 1 ? `${pathname}?pagina=${next}` : pathname, { scroll: true })} />
      ) : null}
    </div>
  );
}
