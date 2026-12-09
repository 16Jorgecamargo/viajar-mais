"use client";

import type { AdminPartner, PartnerStatus } from "@viajar/contracts";
import { partnerStatuses } from "@viajar/contracts";
import { BedDouble, ChevronRight, Tent } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatRelative, pluralize } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useAdminPartnersQuery } from "../hooks";
import { formatPartnerDocument, partnerKindLabels, partnerStatusMeta } from "../partner-format";
import { PartnerDetailSheet } from "./partner-detail-sheet";

const PAGE_SIZE = 12;
type StatusFilter = PartnerStatus | "all";

const filterLabels: Record<StatusFilter, string> = {
  pending: "Pendentes",
  approved: "Aprovadas",
  rejected: "Recusadas",
  suspended: "Suspensas",
  all: "Todas",
};

const filterOrder: StatusFilter[] = ["pending", "approved", "rejected", "suspended", "all"];

const emptyCopy: Record<StatusFilter, { title: string; description: string }> = {
  pending: { title: "Nenhuma solicitação aguardando", description: "Quando alguém pedir para ser parceiro, a solicitação aparece aqui para análise." },
  approved: { title: "Nenhuma parceria aprovada", description: "As solicitações aprovadas aparecem nesta aba." },
  rejected: { title: "Nenhuma solicitação recusada", description: "As solicitações recusadas e seus motivos aparecem nesta aba." },
  suspended: { title: "Nenhuma parceria suspensa", description: "Parcerias suspensas aparecem nesta aba." },
  all: { title: "Nenhuma solicitação de parceria", description: "Ainda não há pedidos de parceria na plataforma." },
};

function readFilter(value: string | null): StatusFilter {
  if (value === "all") return "all";
  return (partnerStatuses as readonly string[]).includes(value ?? "") ? (value as PartnerStatus) : "pending";
}

function readPage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function KindIcon({ kind }: { kind: AdminPartner["kind"] }) {
  const Icon = kind === "lodging" ? BedDouble : Tent;
  return <Icon aria-hidden="true" className="size-4 text-moss-700" />;
}

function MobileList({ rows, onOpen }: { rows: AdminPartner[]; onOpen: (partner: AdminPartner) => void }) {
  return (
    <ul className="flex flex-col gap-3 md:hidden">
      {rows.map((partner) => (
        <li key={partner.id}>
          <button
            type="button"
            onClick={() => onOpen(partner)}
            className="flex w-full items-center gap-3 rounded-card border border-cream-500/80 bg-cream-50 p-4 text-left shadow-[var(--shadow-paper)] transition-colors hover:bg-cream-100"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Badge tone={partnerStatusMeta[partner.status].tone}>{partnerStatusMeta[partner.status].label}</Badge>
                <span className="inline-flex items-center gap-1 text-[0.9rem] text-ink-muted">
                  <KindIcon kind={partner.kind} />
                  {partnerKindLabels[partner.kind]}
                </span>
              </div>
              <p className="truncate font-semibold text-forest-900">{partner.tradeName}</p>
              <p className="truncate text-[0.92rem] text-ink-muted">
                {partner.applicant.name} · {formatRelative(partner.createdAt)}
              </p>
            </div>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function MobileSkeleton() {
  return (
    <div className="flex flex-col gap-3 md:hidden" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex flex-col gap-2 rounded-card border border-cream-500/70 bg-cream-50 p-4">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function AdminPartnersScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filter = readFilter(searchParams.get("status"));
  const page = readPage(searchParams.get("pagina"));
  const query = useAdminPartnersQuery({ status: filter === "all" ? undefined : filter, page, pageSize: PAGE_SIZE });
  const [selected, setSelected] = useState<AdminPartner | null>(null);

  const navigate = (next: { filter?: StatusFilter; page?: number }) => {
    const params = new URLSearchParams(searchParams.toString());
    const nextFilter = next.filter ?? filter;
    const nextPage = next.page ?? 1;
    if (nextFilter === "pending") params.delete("status");
    else params.set("status", nextFilter);
    if (nextPage > 1) params.set("pagina", String(nextPage));
    else params.delete("pagina");
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  const columns: DataTableColumn<AdminPartner>[] = [
    {
      id: "tradeName",
      header: "Negócio",
      cell: (partner) => (
        <div className="flex flex-col">
          <span className="font-semibold text-forest-900">{partner.tradeName}</span>
          <span className="text-[0.9rem] text-ink-muted">{formatPartnerDocument(partner.document)}</span>
        </div>
      ),
    },
    {
      id: "kind",
      header: "Tipo",
      cell: (partner) => (
        <span className="inline-flex items-center gap-1.5 text-ink-soft">
          <KindIcon kind={partner.kind} />
          {partnerKindLabels[partner.kind]}
        </span>
      ),
    },
    {
      id: "applicant",
      header: "Solicitante",
      cell: (partner) => (
        <div className="flex flex-col">
          <span className="text-forest-900">{partner.applicant.name}</span>
          <span className="text-[0.9rem] text-ink-muted">{partner.applicant.email}</span>
        </div>
      ),
    },
    {
      id: "createdAt",
      header: "Enviada em",
      cell: (partner) => <span className="whitespace-nowrap text-ink-soft">{formatDate(partner.createdAt)}</span>,
    },
    {
      id: "status",
      header: "Situação",
      cell: (partner) => <Badge tone={partnerStatusMeta[partner.status].tone}>{partnerStatusMeta[partner.status].label}</Badge>,
    },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (partner) => (
        <Button variant={partner.status === "pending" ? "secondary" : "paper"} size="sm" onClick={() => setSelected(partner)} aria-label={`Abrir solicitação de ${partner.tradeName}`}>
          {partner.status === "pending" ? "Analisar" : "Detalhes"}
        </Button>
      ),
    },
  ];

  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const empty = emptyCopy[filter];

  let body;
  if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (!query.isPending && rows.length === 0) {
    body = (
      <div className="rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]">
        <EmptyState
          art={filter === "pending" ? "araucaria" : "compass"}
          title={page > 1 ? "Esta página ficou vazia" : empty.title}
          description={page > 1 ? "As solicitações mudaram desde que a lista foi aberta." : empty.description}
          action={
            page > 1 ? (
              <Button variant="paper" onClick={() => navigate({ page: 1 })}>
                Voltar para a primeira página
              </Button>
            ) : filter !== "all" ? (
              <Button variant="paper" onClick={() => navigate({ filter: "all" })}>
                Ver todas as solicitações
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  } else {
    body = (
      <>
        <div className="hidden md:block">
          <DataTable columns={columns} rows={rows} getRowId={(partner) => partner.id} caption={`Solicitações de parceria: ${filterLabels[filter]}`} loading={query.isPending} loadingRows={5} />
        </div>
        {query.isPending ? <MobileSkeleton /> : <MobileList rows={rows} onOpen={setSelected} />}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(value) => navigate({ filter: readFilter(value) })}>
          <TabsList aria-label="Filtrar por situação">
            {filterOrder.map((value) => (
              <TabsTrigger key={value} value={value}>
                {filterLabels[value]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {meta ? (
          <p className={cn("text-[0.98rem] text-ink-muted", query.isFetching && "opacity-60")} aria-live="polite">
            {pluralize(meta.total, "solicitação", "solicitações")}
          </p>
        ) : null}
      </div>
      {body}
      {meta && meta.totalPages > 1 ? (
        <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(target) => navigate({ page: target })} label="Páginas de solicitações" />
      ) : null}
      <PartnerDetailSheet partner={selected} onOpenChange={(open) => !open && setSelected(null)} onReviewed={setSelected} />
    </div>
  );
}
