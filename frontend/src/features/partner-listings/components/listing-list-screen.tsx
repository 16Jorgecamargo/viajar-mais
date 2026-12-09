"use client";

import type { ListingStatus, Photo } from "@viajar/contracts";
import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { pluralize } from "@/lib/format";
import { ListingRow, ListingRowSkeleton } from "./listing-row";
import { ListingStatusFilter, readListingStatus, type ListingStatusFilterValue } from "./listing-status-filter";

export interface ListingRowData {
  id: string;
  name: string;
  status: ListingStatus;
  rejectionReason: string | null;
  coverPhoto: Photo | null;
  subtitle: string;
  facts: ReactNode[];
  ratingAvg: number;
  ratingCount: number;
  updatedAt: string;
  actions: ReactNode;
  href: string;
}

interface ListingQueryResult {
  data: { meta: { total: number; totalPages: number } } | undefined;
  rows: ListingRowData[];
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => unknown;
}

interface ListingListScreenProps {
  nounSingular: string;
  nounPlural: string;
  newHref: string;
  newLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  useListing: (params: { status: ListingStatus | undefined; page: number }) => ListingQueryResult;
}

function readPage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function ListingListScreen({ nounSingular, nounPlural, newHref, newLabel, emptyTitle, emptyDescription, useListing }: ListingListScreenProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filter = readListingStatus(searchParams.get("status"));
  const page = readPage(searchParams.get("pagina"));
  const query = useListing({ status: filter === "all" ? undefined : filter, page });

  const navigate = (next: { filter?: ListingStatusFilterValue; page?: number }) => {
    const params = new URLSearchParams(searchParams.toString());
    const nextFilter = next.filter ?? filter;
    const nextPage = next.page ?? 1;
    if (nextFilter === "all") params.delete("status");
    else params.set("status", nextFilter);
    if (nextPage > 1) params.set("pagina", String(nextPage));
    else params.delete("pagina");
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  let body: ReactNode;
  if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (query.isPending) {
    body = (
      <ul className="flex flex-col gap-3" aria-busy="true">
        {[0, 1, 2].map((index) => (
          <ListingRowSkeleton key={index} />
        ))}
      </ul>
    );
  } else if (query.rows.length === 0) {
    const filtered = filter !== "all" || page > 1;
    body = (
      <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
        <EmptyState
          art={filtered ? "compass" : "araucaria"}
          title={filtered ? `Nenhum anúncio nesta situação` : emptyTitle}
          description={filtered ? `Não há ${nounPlural} com este filtro agora.` : emptyDescription}
          action={
            filtered ? (
              <Button variant="paper" onClick={() => navigate({ filter: "all", page: 1 })}>
                Limpar filtro
              </Button>
            ) : (
              <Link href={newHref} className={buttonVariants({ variant: "primary" })}>
                <Plus aria-hidden="true" />
                {newLabel}
              </Link>
            )
          }
        />
      </div>
    );
  } else {
    body = (
      <ul className="flex flex-col gap-3" aria-busy={query.isFetching || undefined}>
        {query.rows.map(({ id, ...row }) => (
          <ListingRow key={id} {...row} />
        ))}
      </ul>
    );
  }

  const total = query.data?.meta.total;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <ListingStatusFilter value={filter} onChange={(next) => navigate({ filter: next, page: 1 })} />
        {total !== undefined ? (
          <p className="text-[0.95rem] text-ink-muted" aria-live="polite">
            {pluralize(total, nounSingular, nounPlural)}
          </p>
        ) : null}
      </div>
      {body}
      {query.data && query.data.meta.totalPages > 1 ? (
        <Pagination page={page} totalPages={query.data.meta.totalPages} onPageChange={(next) => navigate({ page: next })} />
      ) : null}
    </div>
  );
}
