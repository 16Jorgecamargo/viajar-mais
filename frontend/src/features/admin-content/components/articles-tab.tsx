"use client";

import { articleStatuses, type AdminArticle } from "@viajar/contracts";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { articleStatusMeta, optionsFromMeta } from "@/components/admin/admin-labels";
import { AdminResults } from "@/components/admin/admin-results";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ClearFiltersButton, FilterBar, SearchFilter, SelectFilter } from "@/components/admin/filter-bar";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { IconButton } from "@/components/ui/icon-button";
import { formatDate } from "@/lib/format";
import { useAdminArticlesQuery, useDeleteArticleMutation } from "../hooks";

const FILTER_KEYS = ["q", "status"] as const;
const statusOptions = optionsFromMeta(articleStatusMeta);

export function ArticlesTab() {
  const filters = useUrlFilters(FILTER_KEYS);
  const status = pickOption(filters.values.status, articleStatuses);
  const query = useAdminArticlesQuery({ q: filters.values.q || undefined, status, page: filters.page, pageSize: 12 });
  const remove = useDeleteArticleMutation();
  const [target, setTarget] = useState<AdminArticle | null>(null);

  const columns: DataTableColumn<AdminArticle>[] = [
    {
      id: "title",
      header: "Artigo",
      cell: (article) => (
        <div className="flex items-center gap-3">
          {article.coverImage ? <img src={article.coverImage} alt="" className="size-12 shrink-0 rounded-sm border border-cream-500 object-cover" /> : <span className="size-12 shrink-0 rounded-sm border border-dashed border-cream-500 bg-cream-200" aria-hidden="true" />}
          <div className="flex min-w-0 flex-col">
            <Link href={`/admin/conteudo/artigos/${article.id}`} className="font-semibold text-forest-900 hover:underline">
              {article.title}
            </Link>
            <span className="line-clamp-1 max-w-[42ch] text-[0.9rem] text-ink-muted">{article.excerpt}</span>
          </div>
        </div>
      ),
    },
    { id: "destination", header: "Destino", cell: (article) => <span className="text-ink-soft">{article.destination?.name ?? "—"}</span> },
    { id: "status", header: "Situação", cell: (article) => <Badge tone={articleStatusMeta[article.status].tone}>{articleStatusMeta[article.status].label}</Badge> },
    {
      id: "date",
      header: "Publicação",
      cell: (article) => <span className="whitespace-nowrap text-ink-soft">{article.publishedAt ? formatDate(article.publishedAt) : "Não publicado"}</span>,
    },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (article) => (
        <div className="flex justify-end gap-1">
          <Link href={`/admin/conteudo/artigos/${article.id}`} className={buttonVariants({ variant: "paper", size: "sm" })} aria-label={`Editar ${article.title}`}>
            <Pencil aria-hidden="true" />
            Editar
          </Link>
          <IconButton label={`Excluir ${article.title}`} onClick={() => setTarget(article)}>
            <Trash2 aria-hidden="true" />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SearchFilter label="Buscar" value={filters.values.q} onChange={(q) => filters.update({ q })} placeholder="Título ou resumo" />
        <SelectFilter label="Situação" value={status} onChange={(value) => filters.update({ status: value })} options={statusOptions} allLabel="Todas" />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(article) => article.id}
        caption="Artigos do blog"
        noun={["artigo", "artigos"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        toolbar={
          <Link href="/admin/conteudo/artigos/novo" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            <Plus aria-hidden="true" />
            Novo artigo
          </Link>
        }
        empty={{ title: "Nenhum artigo ainda", description: "Escreva o primeiro artigo do blog com dicas e histórias do Paraná.", art: "train" }}
        mobileCard={(article) => (
          <div className="flex flex-col gap-2 rounded-card border border-cream-500/80 bg-cream-50 p-4 shadow-[var(--shadow-paper)]">
            <div className="flex items-center gap-2">
              <Badge tone={articleStatusMeta[article.status].tone}>{articleStatusMeta[article.status].label}</Badge>
              <span className="text-[0.9rem] text-ink-muted">{article.publishedAt ? formatDate(article.publishedAt) : "Não publicado"}</span>
            </div>
            <Link href={`/admin/conteudo/artigos/${article.id}`} className="font-semibold text-forest-900 hover:underline">
              {article.title}
            </Link>
            <p className="line-clamp-2 text-[0.92rem] text-ink-muted">{article.excerpt}</p>
            <div className="flex justify-end">
              <IconButton label={`Excluir ${article.title}`} onClick={() => setTarget(article)}>
                <Trash2 aria-hidden="true" />
              </IconButton>
            </div>
          </div>
        )}
      />
      <ConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
        title="Excluir artigo?"
        description={
          <>
            <strong className="font-semibold text-forest-900">{target?.title}</strong> sai do blog e não poderá ser recuperado.
          </>
        }
        confirmLabel="Excluir artigo"
        pendingLabel="Excluindo…"
        pending={remove.isPending}
        onConfirm={() => target && remove.mutate(target.id, { onSuccess: () => setTarget(null) })}
      />
    </div>
  );
}
