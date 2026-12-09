"use client";

import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AnimatedList } from "@/components/motion/animated-list";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { SkeletonCard } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { pluralize } from "@/lib/format";
import { readPageParam, useQueryState } from "@/lib/use-query-state";
import { useArticlesQuery } from "@/features/content/hooks";
import { ArticleCard } from "./article-card";

const PAGE_SIZE = 9;

export function BlogList() {
  const { searchParams, setParams } = useQueryState();
  const q = searchParams.get("q")?.trim().slice(0, 80) || undefined;
  const page = readPageParam(searchParams.get("pagina"));
  const articles = useArticlesQuery({ q, page, pageSize: PAGE_SIZE });
  const [draft, setDraft] = useState(q ?? "");
  const [synced, setSynced] = useState(q);
  if (synced !== q) {
    setSynced(q);
    setDraft(q ?? "");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setParams({ q: draft.trim() || null, pagina: null });
  }

  const items = articles.data?.data ?? [];
  const showFeatured = page === 1 && !q && items.length > 0;
  const [featured, ...others] = items;
  const gridItems = showFeatured ? others : items;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 pb-20 sm:px-8">
      <form role="search" onSubmit={submit} className="flex max-w-xl gap-2">
        <label htmlFor="blog-search" className="sr-only">
          Buscar artigos
        </label>
        <div className="min-w-0 flex-1">
          <Input id="blog-search" type="search" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Buscar por tema ou cidade" leading={<Search aria-hidden="true" />} maxLength={80} />
        </div>
        <Button type="submit" variant="secondary" className="h-12">
          Buscar
        </Button>
      </form>

      {articles.isPending ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : articles.isError ? (
        <QueryError error={articles.error} onRetry={() => articles.refetch()} retrying={articles.isFetching} />
      ) : items.length === 0 ? (
        q ? (
          <EmptyState
            art="capybara"
            title={`Nenhum artigo sobre “${q}”`}
            description="Tente outra palavra, como o nome de uma cidade ou de uma comida típica."
            action={
              <Button variant="primary" onClick={() => setParams({ q: null, pagina: null })}>
                Limpar busca
              </Button>
            }
          />
        ) : (
          <EmptyState art="gralha" title="Nenhum artigo publicado ainda" description="As primeiras histórias do Paraná estão sendo escritas. Volte em breve." />
        )
      ) : (
        <div className={cn("flex flex-col gap-8 transition-opacity", articles.isFetching && "opacity-60")}>
          {q ? (
            <p className="text-ink-soft" aria-live="polite">
              {pluralize(articles.data.meta.total, "artigo encontrado", "artigos encontrados")}
            </p>
          ) : null}
          {showFeatured && featured ? <ArticleCard article={featured} featured /> : null}
          {gridItems.length > 0 ? (
            <AnimatedList items={gridItems} getKey={(article) => article.id} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" renderItem={(article) => <ArticleCard article={article} />} />
          ) : null}
          <Pagination page={page} totalPages={articles.data.meta.totalPages} onPageChange={(next) => setParams({ pagina: next })} />
        </div>
      )}
    </div>
  );
}
