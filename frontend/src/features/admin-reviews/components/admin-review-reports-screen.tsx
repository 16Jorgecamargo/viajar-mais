"use client";

import type { ReportStatus, ReviewReportView } from "@viajar/contracts";
import { reportStatuses } from "@viajar/contracts";
import { BedDouble, EyeOff, Flag, Tent } from "lucide-react";
import { useState } from "react";
import { reportStatusMeta, reservationKindLabels } from "@/components/admin/admin-labels";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, pluralize } from "@/lib/format";
import { useReviewReportsQuery } from "../hooks";
import { ResolveReportDialog } from "./resolve-report-dialog";

const PAGE_SIZE = 10;
const FILTER_KEYS = ["status"] as const;
type StatusTab = ReportStatus | "todas";
const tabOrder: StatusTab[] = ["open", "resolved", "dismissed", "todas"];
const tabLabels: Record<StatusTab, string> = { open: "Abertas", resolved: "Resolvidas", dismissed: "Arquivadas", todas: "Todas" };

const emptyCopy: Record<StatusTab, { title: string; description: string }> = {
  open: { title: "Nenhuma denúncia aberta", description: "Quando alguém denunciar uma avaliação, ela aparece aqui para você decidir se fica ou sai do ar." },
  resolved: { title: "Nenhuma denúncia resolvida", description: "Denúncias que terminaram com a avaliação oculta aparecem nesta aba." },
  dismissed: { title: "Nenhuma denúncia arquivada", description: "Denúncias em que a avaliação foi mantida aparecem nesta aba." },
  todas: { title: "Nenhuma denúncia registrada", description: "A comunidade ainda não denunciou nenhuma avaliação." },
};

function ReportCard({ report, onResolve }: { report: ReviewReportView; onResolve: (report: ReviewReportView) => void }) {
  const status = reportStatusMeta[report.status];
  const KindIcon = report.review.listing.kind === "lodging" ? BedDouble : Tent;
  return (
    <article className="grid gap-4 rounded-card border border-cream-500/80 bg-cream-50 p-5 shadow-[var(--shadow-paper)] lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[0.92rem] text-ink-muted">
          <Badge tone={status.tone}>{status.label}</Badge>
          {report.review.status === "hidden" ? (
            <Badge tone="neutral">
              <EyeOff aria-hidden="true" />
              Avaliação oculta
            </Badge>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <KindIcon aria-hidden="true" className="size-4 text-moss-700" />
            {reservationKindLabels[report.review.listing.kind]} · {report.review.listing.name}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <RatingStars value={report.review.rating} showValue={false} />
            {report.review.title ? <h2 className="font-serif text-[1.15rem] font-bold text-forest-900">{report.review.title}</h2> : null}
          </div>
          <blockquote className="whitespace-pre-line border-l-[3px] border-cream-500 pl-3 text-[0.98rem] leading-relaxed text-ink-soft">{report.review.comment}</blockquote>
          <p className="text-[0.9rem] text-ink-muted">
            Por {report.review.author.name} em {formatDate(report.review.createdAt)}
          </p>
          {report.review.partnerReply ? (
            <p className="rounded-field bg-cream-200/70 px-3 py-2 text-[0.92rem] text-ink-soft">
              <span className="font-semibold text-forest-900">Resposta do parceiro: </span>
              {report.review.partnerReply}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-field border border-terracotta-600/25 bg-terracotta-100/35 p-4">
        <p className="inline-flex items-center gap-1.5 text-[0.9rem] font-semibold text-terracotta-800">
          <Flag aria-hidden="true" className="size-4" />
          Denúncia de {report.reporter.name}
        </p>
        <p className="text-[0.95rem] text-ink-soft">{report.reason}</p>
        <p className="text-[0.85rem] text-ink-muted">Recebida em {formatDateTime(report.createdAt)}</p>
        {report.status === "open" ? (
          <Button variant="secondary" size="sm" onClick={() => onResolve(report)} className="mt-auto self-start">
            Resolver denúncia
          </Button>
        ) : (
          <div className="mt-auto flex flex-col gap-1 border-t border-terracotta-600/20 pt-3 text-[0.9rem] text-ink-soft">
            {report.resolvedAt ? <p>Decidida em {formatDateTime(report.resolvedAt)}</p> : null}
            {report.resolutionNote ? <p className="text-ink-muted">Observação: {report.resolutionNote}</p> : null}
          </div>
        )}
      </div>
    </article>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div key={index} className="grid gap-4 rounded-card border border-cream-500/70 bg-cream-50 p-5 lg:grid-cols-[1fr_18rem]">
          <div className="flex flex-col gap-2.5">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-16 w-full" />
          </div>
          <Skeleton className="h-32 w-full" />
        </div>
      ))}
    </div>
  );
}

export function AdminReviewReportsScreen() {
  const filters = useUrlFilters(FILTER_KEYS);
  const tab: StatusTab = filters.values.status === "todas" ? "todas" : (pickOption(filters.values.status, reportStatuses) ?? "open");
  const query = useReviewReportsQuery({ status: tab === "todas" ? undefined : tab, page: filters.page, pageSize: PAGE_SIZE });
  const [resolving, setResolving] = useState<ReviewReportView | null>(null);
  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;

  let body;
  if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (query.isPending) {
    body = <ListSkeleton />;
  } else if (rows.length === 0) {
    const outOfRange = filters.page > 1;
    body = (
      <div className="rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]">
        <EmptyState
          art={tab === "open" ? "capybara" : "compass"}
          title={outOfRange ? "Esta página ficou vazia" : emptyCopy[tab].title}
          description={outOfRange ? "A lista mudou desde que foi aberta." : emptyCopy[tab].description}
          action={
            outOfRange ? (
              <Button variant="paper" onClick={() => filters.setPage(1)}>
                Voltar para a primeira página
              </Button>
            ) : tab !== "todas" ? (
              <Button variant="paper" onClick={() => filters.update({ status: "todas" })}>
                Ver todas as denúncias
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  } else {
    body = (
      <ul className={cn("flex flex-col gap-4", query.isFetching && "opacity-70 transition-opacity")}>
        {rows.map((report) => (
          <li key={report.id}>
            <ReportCard report={report} onResolve={setResolving} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={(value) => filters.update({ status: value === "open" ? "" : value })}>
          <TabsList aria-label="Filtrar por situação">
            {tabOrder.map((value) => (
              <TabsTrigger key={value} value={value}>
                {tabLabels[value]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {meta ? (
          <p className={cn("text-[0.98rem] text-ink-muted", query.isFetching && "opacity-60")} aria-live="polite">
            {pluralize(meta.total, "denúncia", "denúncias")}
          </p>
        ) : null}
      </div>
      {body}
      {meta && meta.totalPages > 1 ? <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={filters.setPage} label="Páginas de denúncias" /> : null}
      <ResolveReportDialog report={resolving} onOpenChange={(open) => !open && setResolving(null)} />
    </div>
  );
}
