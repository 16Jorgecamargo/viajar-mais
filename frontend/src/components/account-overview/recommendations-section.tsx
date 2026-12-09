"use client";

import type { Recommendation } from "@viajar/contracts";
import { MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { artAssets } from "@/components/art/assets";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { OverviewSection } from "@/features/account/components/overview-layout";
import { useRecommendationsQuery } from "@/features/recommendations/hooks";
import { formatCents } from "@/lib/format";

const PREVIEW_LIMIT = 4;

function recommendationHref(item: Recommendation): string {
  if (item.type === "accommodation") return `/hospedagens/${item.slug}`;
  if (item.type === "experience") return `/experiencias/${item.slug}`;
  return `/destinos/${item.slug}`;
}

function RecommendationCard({ item }: { item: Recommendation }) {
  return (
    <li className="group relative flex gap-3 xl:flex-col rounded-card border border-cream-500/80 bg-cream-50 p-2.5 transition-shadow hover:shadow-[var(--shadow-lift)]">
      <div className="aspect-square w-24 shrink-0 overflow-hidden rounded-[0.9rem] bg-cream-300 sm:w-28 xl:aspect-[4/3] xl:w-full">
        {item.coverImage ? (
          <img src={item.coverImage} alt={item.coverAlt ?? ""} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <img src={item.type === "experience" ? artAssets.landmarkFalls : artAssets.landmarkChalet} alt="" aria-hidden="true" className="size-full object-contain p-2" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-0.5 pr-1">
        <span className="flex items-start gap-1 text-[0.82rem] font-semibold leading-snug text-terracotta-800">
          <Sparkles aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {item.reason}
        </span>
        <h3 className="font-serif text-[1.08rem] font-bold leading-tight text-forest-900">
          <Link href={recommendationHref(item)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {item.name}
          </Link>
        </h3>
        <span className="flex items-center gap-1 truncate text-[0.88rem] text-ink-muted">
          <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
          {item.destinationName ?? item.region.name}
        </span>
        {item.fromPriceCents !== null ? (
          <span className="mt-auto text-[0.9rem] text-ink-soft">
            a partir de <strong className="font-semibold tabular-nums text-forest-900">{formatCents(item.fromPriceCents)}</strong>
          </span>
        ) : null}
      </div>
    </li>
  );
}

function RecommendationsPreview() {
  const query = useRecommendationsQuery({ type: "accommodation", limit: PREVIEW_LIMIT });
  if (query.isPending) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
        {Array.from({ length: PREVIEW_LIMIT }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-card" />
        ))}
      </div>
    );
  }
  if (query.isError) return <QueryError compact error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  if (query.data.data.length === 0) {
    return (
      <EmptyState
        compact
        art="compass"
        title="Ainda estamos conhecendo você"
        description="Salve favoritos e faça reservas para receber sugestões do seu jeito."
        action={
          <Link href="/explorar" className={buttonVariants({ variant: "paper", size: "sm" })}>
            Explorar
          </Link>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {query.data.personalized ? null : <p className="text-[0.92rem] text-ink-muted">Sugestões populares enquanto aprendemos o que você curte.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {query.data.data.map((item) => (
          <RecommendationCard key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

export function RecommendationsSection() {
  return (
    <OverviewSection id="recommendations" title="Para você" description="Escolhidas a partir das suas viagens e favoritos." action={{ href: "/hospedagens", label: "Ver mais" }} span="full">
      <RecommendationsPreview />
    </OverviewSection>
  );
}
