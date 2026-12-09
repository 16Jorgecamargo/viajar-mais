"use client";

import type { ArticleSummary } from "@viajar/contracts";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { Card, CardMedia } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatLongDate } from "@/lib/format";

const fallbackCover = "/assets/images/journey/story-park.webp";

export function ArticleCard({ article, featured }: { article: ArticleSummary; featured?: boolean }) {
  return (
    <Card interactive className={cn("group h-full", featured && "md:grid md:grid-cols-[1.2fr_1fr]")}>
      <CardMedia src={article.coverImage ?? fallbackCover} alt={article.coverAlt ?? article.title} aspect={featured ? "aspect-[4/3] md:aspect-auto md:h-full" : "aspect-[16/10]"} />
      <div className={cn("flex flex-1 flex-col gap-2.5 px-5 pb-5 pt-2", featured && "md:justify-center md:p-8")}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9rem] text-ink-muted">
          {article.publishedAt ? <time dateTime={article.publishedAt}>{formatLongDate(article.publishedAt)}</time> : null}
          {article.destination ? (
            <span className="inline-flex items-center gap-1 text-terracotta-800">
              <MapPin aria-hidden="true" className="size-3.5" />
              {article.destination.name}
            </span>
          ) : null}
        </p>
        <h3 className={cn("font-serif font-bold leading-snug text-forest-900", featured ? "text-[clamp(1.6rem,2.6vw,2.2rem)] font-display font-normal" : "text-[1.3rem]")}>
          <Link
            href={`/blog/${article.slug}`}
            className="outline-none after:absolute after:inset-0 after:z-10 after:rounded-card focus-visible:after:outline focus-visible:after:outline-3 focus-visible:after:outline-petrol-700"
          >
            {article.title}
          </Link>
        </h3>
        <p className={cn("text-ink-soft", featured ? "text-[1.08rem]" : "line-clamp-3 text-[0.98rem]")}>{article.excerpt}</p>
        <p className="mt-auto pt-2 text-[0.9rem] font-medium text-ink-muted">Por {article.authorName}</p>
      </div>
    </Card>
  );
}
