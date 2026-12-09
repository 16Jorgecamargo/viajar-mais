"use client";

import type { Article } from "@viajar/contracts";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { artAssets } from "@/components/art/assets";
import { PaperWave } from "@/components/art/paper-wave";
import { Breadcrumbs } from "@/components/catalog/detail-blocks";
import { buttonVariants } from "@/components/ui/button";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { isApiError } from "@/lib/api-error";
import { formatLongDate } from "@/lib/format";
import { useArticleQuery } from "@/features/content/hooks";
import { Markdown } from "./markdown";

const fallbackCover = "/assets/images/journey/story-park.webp";

function ArticleBody({ article }: { article: Article }) {
  return (
    <article>
      <header className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-20 bg-gradient-to-b from-[#f9d7ac] via-orange-100 to-cream-200" aria-hidden="true" />
        <div className="mx-auto flex max-w-4xl flex-col gap-4 px-5 pb-10 pt-8 sm:px-8 md:pt-12">
          <Breadcrumbs items={[{ href: "/blog", label: "Blog" }, { label: article.title }]} />
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.95rem] text-ink-muted">
            {article.publishedAt ? <time dateTime={article.publishedAt}>{formatLongDate(article.publishedAt)}</time> : null}
            <span>Por {article.authorName}</span>
            {article.destination ? (
              <Link href={`/destinos/${article.destination.slug}`} className="inline-flex items-center gap-1 font-medium text-terracotta-800 underline-offset-4 hover:underline">
                <MapPin aria-hidden="true" className="size-4" />
                {article.destination.name}
              </Link>
            ) : null}
          </p>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.04] text-forest-900">{article.title}</h1>
          <p className="max-w-[60ch] font-serif text-[1.3rem] italic leading-snug text-forest-800">{article.excerpt}</p>
        </div>
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="relative rotate-[-0.6deg] rounded-sheet border-[10px] border-cream-50 bg-cream-50 shadow-[var(--shadow-float)]">
            <img src={article.coverImage ?? fallbackCover} alt={article.coverAlt ?? ""} className="aspect-[16/9] w-full rounded-card object-cover" />
          </div>
        </div>
        <PaperWave tone="cream" className="absolute inset-x-0 -bottom-px" crest="48px" />
      </header>
      <div className="mx-auto max-w-[44rem] px-5 pb-12 pt-10 sm:px-8">
        <Markdown source={article.body} />
        <div className="mt-12 flex flex-col items-start gap-5 border-t border-dashed border-cream-500 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/blog" className={buttonVariants({ variant: "ghost" })}>
            <ArrowLeft aria-hidden="true" />
            Todos os artigos
          </Link>
          {article.destination ? (
            <Link href={`/destinos/${article.destination.slug}`} className={buttonVariants({ variant: "primary" })}>
              Conhecer {article.destination.name}
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : (
            <Link href="/explorar" className={buttonVariants({ variant: "primary" })}>
              Planejar a viagem
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </div>
        <img src={artAssets.gralha} alt="" aria-hidden="true" className="mx-auto mt-10 w-24 opacity-90" />
      </div>
    </article>
  );
}

export function ArticleView({ slug, initialData }: { slug: string; initialData: Article | null }) {
  const query = useArticleQuery(slug, initialData);
  if (query.isPending) return <GralhaLoader className="py-32" label="Abrindo o artigo…" />;
  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <div className="px-5 py-16">
          <NotFoundState
            title="Artigo não encontrado"
            description="Ele pode ter saído do ar ou o endereço mudou."
            action={
              <Link href="/blog" className={buttonVariants({ variant: "primary" })}>
                Ver o blog
              </Link>
            }
          />
        </div>
      );
    }
    return <QueryError className="px-5 py-16" error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }
  return <ArticleBody article={query.data} />;
}
