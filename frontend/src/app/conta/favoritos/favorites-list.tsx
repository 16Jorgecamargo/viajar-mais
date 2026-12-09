"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { favoriteTargets, type Favorite, type FavoriteTarget, type Paginated } from "@viajar/contracts";
import { BedDouble, MapPin, Tent } from "lucide-react";
import Link from "next/link";
import { artAssets } from "@/components/art/assets";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { HoverLift } from "@/components/motion/hover-lift";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QueryError } from "@/components/ui/query-error";
import { RatingStars } from "@/components/ui/rating-stars";
import { SkeletonCard } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { favoriteKeys } from "@/features/favorites/keys";
import { cn } from "@/lib/cn";
import { formatCents, pluralize } from "@/lib/format";
import { http } from "@/lib/http";
import { pickParam, readPageParam, useQueryState } from "@/lib/use-query-state";
import { useSessionStore } from "@/stores/session";

const PAGE_SIZE = 12;
const ALL = "todos";
const targetParam: Record<FavoriteTarget, string> = { accommodation: "hospedagens", experience: "experiencias" };
const targetLabel: Record<FavoriteTarget, string> = { accommodation: "Hospedagens", experience: "Experiências" };

interface FavoriteListParams {
  target?: FavoriteTarget;
  page: number;
  pageSize: number;
}

async function listFavorites(params: FavoriteListParams): Promise<Paginated<Favorite>> {
  const { data } = await http.get<Paginated<Favorite>>("/favorites", {
    params: { page: params.page, pageSize: params.pageSize, ...(params.target ? { target: params.target } : {}) },
  });
  return data;
}

function useFavoritesListQuery(params: FavoriteListParams) {
  const authenticated = useSessionStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: [...favoriteKeys.all, "list", params],
    queryFn: () => listFavorites(params),
    enabled: authenticated,
    placeholderData: keepPreviousData,
  });
}

function detailHref(favorite: Favorite): string {
  return `/${targetParam[favorite.target]}/${favorite.card.slug}`;
}

function FavoriteCard({ favorite }: { favorite: Favorite }) {
  const { card } = favorite;
  const KindIcon = favorite.target === "accommodation" ? BedDouble : Tent;
  return (
    <li>
      <HoverLift className="h-full">
        <article className="paper-light group relative flex h-full flex-col overflow-hidden rounded-card border border-cream-500/80 shadow-[var(--shadow-paper)]">
          <div className="relative aspect-[4/3] overflow-hidden bg-cream-300">
            {card.coverImage ? (
              <img src={card.coverImage} alt={card.coverAlt ?? card.name} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
            ) : (
              <img src={favorite.target === "experience" ? artAssets.landmarkFalls : artAssets.landmarkChalet} alt="" aria-hidden="true" className="size-full object-contain p-8" />
            )}
            <div className="absolute right-3 top-3 z-20">
              <FavoriteButton target={favorite.target} id={card.id} name={card.name} />
            </div>
            {!card.available ? (
              <Badge tone="warning" className="absolute bottom-3 left-3 z-10">
                Indisponível no momento
              </Badge>
            ) : null}
          </div>
          <div className="flex flex-1 flex-col gap-2 p-4">
            <span className="flex items-center gap-1.5 text-[0.85rem] font-medium text-ink-muted">
              <KindIcon aria-hidden="true" className="size-4" />
              {card.categoryName ?? (favorite.target === "accommodation" ? "Hospedagem" : "Experiência")}
            </span>
            <h3 className="font-serif text-[1.2rem] font-bold leading-tight text-forest-900">
              <Link href={detailHref(favorite)} className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none">
                {card.name}
              </Link>
            </h3>
            <span className="flex items-center gap-1 text-[0.92rem] text-ink-soft">
              <MapPin aria-hidden="true" className="size-4 text-terracotta-700" />
              {card.destination.name} · {card.destination.regionName}
            </span>
            <div className="mt-auto flex items-end justify-between gap-2 border-t border-dashed border-cream-500 pt-3">
              {card.ratingCount > 0 ? <RatingStars value={card.ratingAvg} count={card.ratingCount} /> : <span className="text-[0.88rem] text-ink-muted">Ainda sem avaliações</span>}
              {card.fromPriceCents !== null ? (
                <span className="text-right">
                  <span className="block text-[0.78rem] text-ink-muted">a partir de</span>
                  <span className="font-semibold tabular-nums text-forest-900">{formatCents(card.fromPriceCents)}</span>
                </span>
              ) : null}
            </div>
          </div>
        </article>
      </HoverLift>
    </li>
  );
}

export function FavoritesList() {
  const { searchParams, setParams } = useQueryState();
  const raw = searchParams.get("tipo");
  const target = pickParam<FavoriteTarget>(raw === "hospedagens" ? "accommodation" : raw === "experiencias" ? "experience" : null, favoriteTargets);
  const page = readPageParam(searchParams.get("pagina"));
  const query = useFavoritesListQuery({ target, page, pageSize: PAGE_SIZE });
  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;

  let content;
  if (query.isPending) {
    content = (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    );
  } else if (query.isError) {
    content = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (rows.length === 0 && (target || page > 1)) {
    content = (
      <EmptyState
        art="compass"
        title={target ? `Nenhum favorito em ${targetLabel[target].toLowerCase()}` : "Esta página ficou vazia"}
        description="Veja todos os favoritos ou continue explorando."
        action={
          <Button variant="paper" onClick={() => setParams({ tipo: null, pagina: null })}>
            Ver todos os favoritos
          </Button>
        }
      />
    );
  } else if (rows.length === 0) {
    content = (
      <EmptyState
        art="map"
        title="Sua lista de desejos está vazia"
        description="Toque no coração de uma hospedagem ou experiência para guardar aqui e montar roteiros depois."
        action={
          <Link href="/explorar" className={buttonVariants({ variant: "primary" })}>
            Explorar o Paraná
          </Link>
        }
      />
    );
  } else {
    content = (
      <ul className={cn("grid gap-5 sm:grid-cols-2 xl:grid-cols-3", query.isFetching && "opacity-80")}>
        {rows.map((favorite) => (
          <FavoriteCard key={favorite.id} favorite={favorite} />
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={target ? targetParam[target] : ALL} onValueChange={(value) => setParams({ tipo: value === ALL ? null : value, pagina: null })}>
          <TabsList aria-label="Filtrar favoritos">
            <TabsTrigger value={ALL}>Todos</TabsTrigger>
            {favoriteTargets.map((value) => (
              <TabsTrigger key={value} value={targetParam[value]}>
                {targetLabel[value]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {meta ? (
          <p className="text-[0.95rem] text-ink-muted" aria-live="polite">
            {pluralize(meta.total, "favorito", "favoritos")}
          </p>
        ) : null}
      </div>
      {content}
      {meta && meta.totalPages > 1 ? <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(value) => setParams({ pagina: value })} label="Páginas de favoritos" /> : null}
    </div>
  );
}
