"use client";

import type { PaginationMeta } from "@viajar/contracts";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import type { StateArt } from "@/components/ui/state-illustration";
import { cn } from "@/lib/cn";
import { pluralize } from "@/lib/format";

export interface ResultsQuery<Row> {
  data: { data: Row[]; meta?: PaginationMeta } | undefined;
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => unknown;
}

interface AdminResultsProps<Row> {
  query: ResultsQuery<Row>;
  columns: DataTableColumn<Row>[];
  getRowId: (row: Row) => string;
  caption: string;
  mobileCard: (row: Row) => ReactNode;
  empty: { title: string; description: string; art?: StateArt; action?: ReactNode };
  filtersActive: boolean;
  onClearFilters: () => void;
  onPageChange?: (page: number) => void;
  noun: [string, string];
  toolbar?: ReactNode;
}

function MobileSkeleton() {
  return (
    <div className="flex flex-col gap-3 md:hidden" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex flex-col gap-2 rounded-card border border-cream-500/70 bg-cream-50 p-4">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function AdminResults<Row>({
  query,
  columns,
  getRowId,
  caption,
  mobileCard,
  empty,
  filtersActive,
  onClearFilters,
  onPageChange,
  noun,
  toolbar,
}: AdminResultsProps<Row>) {
  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const total = meta?.total ?? rows.length;

  let body: ReactNode;
  if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (!query.isPending && rows.length === 0) {
    const pageOutOfRange = Boolean(meta && meta.page > 1);
    body = (
      <div className="rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]">
        {filtersActive || pageOutOfRange ? (
          <EmptyState
            art="compass"
            title={pageOutOfRange && !filtersActive ? "Esta página ficou vazia" : "Nada encontrado com esses filtros"}
            description={pageOutOfRange && !filtersActive ? "A lista mudou desde que foi aberta." : "Ajuste a busca ou limpe os filtros para ver todos os registros."}
            action={
              <Button variant="paper" onClick={pageOutOfRange && !filtersActive ? () => onPageChange?.(1) : onClearFilters}>
                {pageOutOfRange && !filtersActive ? "Voltar para a primeira página" : "Limpar filtros"}
              </Button>
            }
          />
        ) : (
          <EmptyState art={empty.art ?? "araucaria"} title={empty.title} description={empty.description} action={empty.action} />
        )}
      </div>
    );
  } else {
    body = (
      <>
        <div className="hidden md:block">
          <DataTable columns={columns} rows={rows} getRowId={getRowId} caption={caption} loading={query.isPending} loadingRows={6} />
        </div>
        {query.isPending ? (
          <MobileSkeleton />
        ) : (
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((row) => (
              <li key={getRowId(row)}>{mobileCard(row)}</li>
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={cn("text-[0.98rem] text-ink-muted", query.isFetching && "opacity-60")} aria-live="polite">
          {query.data ? pluralize(total, noun[0], noun[1]) : " "}
        </p>
        {toolbar}
      </div>
      {body}
      {meta && meta.totalPages > 1 && onPageChange ? (
        <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={onPageChange} label={`Páginas de ${noun[1]}`} />
      ) : null}
    </div>
  );
}

export function MobileRecord({ children, onClick, label }: { children: ReactNode; onClick?: () => void; label?: string }) {
  const className = "flex w-full flex-col gap-2 rounded-card border border-cream-500/80 bg-cream-50 p-4 text-left shadow-[var(--shadow-paper)]";
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-label={label} className={cn(className, "transition-colors hover:bg-cream-100")}>
        {children}
      </button>
    );
  }
  return <div className={className}>{children}</div>;
}
