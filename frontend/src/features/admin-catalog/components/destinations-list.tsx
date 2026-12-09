"use client";

import { destinationStatuses, type DestinationCard } from "@viajar/contracts";
import { ImageOff, Plus, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AdminResults, MobileRecord } from "@/components/admin/admin-results";
import { destinationStatusMeta } from "@/components/admin/admin-labels";
import { ClearFiltersButton, FilterBar, SearchFilter, SelectFilter } from "@/components/admin/filter-bar";
import { pickOption, useUrlFilters } from "@/components/admin/use-url-filters";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Switch } from "@/components/ui/switch";
import { useAdminDestinationsQuery, useCategoriesQuery, useFeatureDestinationMutation, useRegionsQuery } from "../hooks";
import { CreateDestinationDialog } from "./create-destination-dialog";

const PAGE_SIZE = 20;
const filterKeys = ["q", "regiao", "status", "destaque", "categoria"] as const;
const featuredOptions = [
  { value: "sim", label: "Em destaque" },
  { value: "nao", label: "Sem destaque" },
] as const;

function Cover({ destination }: { destination: DestinationCard }) {
  if (!destination.coverImage) {
    return (
      <span className="grid size-12 shrink-0 place-items-center rounded-[0.6rem] border border-dashed border-cream-500 bg-cream-200 text-ink-muted">
        <ImageOff aria-hidden="true" className="size-4" />
      </span>
    );
  }
  return <img src={destination.coverImage} alt="" className="size-12 shrink-0 rounded-[0.6rem] border border-cream-500 object-cover" loading="lazy" />;
}

function FeatureSwitch({ destination }: { destination: DestinationCard }) {
  const feature = useFeatureDestinationMutation();
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const checked = optimistic ?? destination.isFeatured;
  return (
    <Switch
      checked={checked}
      disabled={feature.isPending || (destination.status !== "published" && !checked)}
      title={destination.status !== "published" && !checked ? "Publique o destino antes de colocá-lo em destaque." : undefined}
      aria-label={`Destacar ${destination.name} na página inicial`}
      onCheckedChange={(next) => {
        setOptimistic(next);
        feature.mutate(
          { id: destination.id, featured: next },
          {
            onSuccess: (updated) => toast.success(updated.isFeatured ? `${updated.name} agora está em destaque.` : `${updated.name} saiu dos destaques.`),
            onSettled: () => setOptimistic(null),
          },
        );
      }}
    />
  );
}

export function DestinationsList() {
  const filters = useUrlFilters(filterKeys);
  const { values } = filters;
  const regions = useRegionsQuery();
  const categories = useCategoriesQuery("destination");
  const [creating, setCreating] = useState(false);
  const status = pickOption(values.status, destinationStatuses);
  const featured = values.destaque === "sim" ? true : values.destaque === "nao" ? false : undefined;
  const query = useAdminDestinationsQuery({
    q: values.q || undefined,
    region: values.regiao || undefined,
    status,
    featured,
    category: values.categoria || undefined,
    page: filters.page,
    pageSize: PAGE_SIZE,
  });

  const regionOptions = (regions.data ?? []).map((region) => ({ value: region.code, label: region.name }));
  const categoryOptions = (categories.data ?? []).map((category) => ({ value: category.slug, label: category.name }));

  const columns: DataTableColumn<DestinationCard>[] = [
    {
      id: "name",
      header: "Destino",
      cell: (destination) => (
        <div className="flex items-center gap-3">
          <Cover destination={destination} />
          <div className="flex min-w-0 flex-col">
            <Link href={`/admin/destinos/${destination.id}`} className="font-semibold text-forest-900 underline-offset-4 hover:underline">
              {destination.name}
            </Link>
            <span className="text-[0.9rem] text-ink-muted">{destination.municipality} · {destination.state}</span>
          </div>
        </div>
      ),
    },
    { id: "region", header: "Região", cell: (destination) => <span className="whitespace-nowrap text-ink-soft">{destination.region.name}</span> },
    { id: "category", header: "Categoria", cell: (destination) => <span className="text-ink-soft">{destination.category?.name ?? "—"}</span> },
    {
      id: "listings",
      header: "Anúncios",
      align: "end",
      cell: (destination) => (
        <span className="whitespace-nowrap tabular-nums text-ink-soft" title={`${destination.accommodationCount} hospedagens e ${destination.experienceCount} experiências`}>
          {destination.accommodationCount + destination.experienceCount}
        </span>
      ),
    },
    {
      id: "status",
      header: "Situação",
      cell: (destination) => <Badge tone={destinationStatusMeta[destination.status].tone}>{destinationStatusMeta[destination.status].label}</Badge>,
    },
    { id: "featured", header: "Destaque", align: "center", cell: (destination) => <FeatureSwitch destination={destination} /> },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (destination) => (
        <Link href={`/admin/destinos/${destination.id}`} className={buttonVariants({ variant: "paper", size: "sm" })} aria-label={`Editar ${destination.name}`}>
          Editar
        </Link>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <FilterBar label="Filtrar destinos">
        <SearchFilter label="Buscar" value={values.q} onChange={(q) => filters.update({ q })} placeholder="Nome ou município" className="lg:min-w-52" />
        <SelectFilter label="Região" value={values.regiao} onChange={(regiao) => filters.update({ regiao })} options={regionOptions} allLabel="Todas as regiões" className="lg:w-48" />
        <SelectFilter label="Categoria" value={values.categoria} onChange={(categoria) => filters.update({ categoria })} options={categoryOptions} allLabel="Todas" className="lg:w-44" />
        <SelectFilter
          label="Situação"
          value={status ?? ""}
          onChange={(next) => filters.update({ status: next })}
          options={destinationStatuses.map((value) => ({ value, label: destinationStatusMeta[value].label }))}
          className="lg:w-40"
        />
        <SelectFilter label="Destaque" value={pickOption(values.destaque, ["sim", "nao"] as const) ?? ""} onChange={(destaque) => filters.update({ destaque })} options={featuredOptions} className="lg:w-44" />
        <ClearFiltersButton onClick={filters.clear} visible={filters.active} />
      </FilterBar>
      <AdminResults
        query={query}
        columns={columns}
        getRowId={(destination) => destination.id}
        caption="Destinos cadastrados"
        noun={["destino", "destinos"]}
        filtersActive={filters.active}
        onClearFilters={filters.clear}
        onPageChange={filters.setPage}
        toolbar={
          <Button variant="secondary" onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" />
            Novo destino
          </Button>
        }
        empty={{
          title: "Nenhum destino cadastrado",
          description: "Cadastre o primeiro destino para que ele apareça no mapa e receba anúncios.",
          art: "map",
          action: (
            <Button variant="secondary" onClick={() => setCreating(true)}>
              Cadastrar destino
            </Button>
          ),
        }}
        mobileCard={(destination) => (
          <MobileRecord>
            <div className="flex items-start gap-3">
              <Cover destination={destination} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={destinationStatusMeta[destination.status].tone}>{destinationStatusMeta[destination.status].label}</Badge>
                  {destination.isFeatured ? (
                    <Badge tone="warning">
                      <Star aria-hidden="true" />
                      Destaque
                    </Badge>
                  ) : null}
                </div>
                <Link href={`/admin/destinos/${destination.id}`} className="truncate font-semibold text-forest-900 underline-offset-4 hover:underline">
                  {destination.name}
                </Link>
                <p className="truncate text-[0.92rem] text-ink-muted">
                  {destination.region.name}
                  {destination.category ? ` · ${destination.category.name}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-cream-300 pt-3">
              <label className="flex items-center gap-2 text-[0.92rem] text-ink-soft">
                <FeatureSwitch destination={destination} />
                Destaque
              </label>
              <Link href={`/admin/destinos/${destination.id}`} className={buttonVariants({ variant: "paper", size: "sm" })}>
                Editar
              </Link>
            </div>
          </MobileRecord>
        )}
      />
      <CreateDestinationDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}
