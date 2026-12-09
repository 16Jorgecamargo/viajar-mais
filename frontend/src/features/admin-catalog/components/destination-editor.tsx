"use client";

import type { AdminDestination } from "@viajar/contracts";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { destinationStatusMeta } from "@/components/admin/admin-labels";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { NotFoundState } from "@/components/ui/not-found-state";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { isApiError } from "@/lib/api-error";
import { formatDateTime, pluralize } from "@/lib/format";
import { useAdminDestinationQuery, useFeatureDestinationMutation, usePublishDestinationMutation } from "../hooks";
import { DestinationForm } from "./destination-form";
import { DestinationPhotos } from "./destination-photos";
import { DestinationPoints } from "./destination-points";

const backLink = (
  <Link href="/admin/destinos" className="inline-flex items-center gap-1.5 font-medium text-cream-200/90 underline-offset-4 hover:underline">
    <ArrowLeft aria-hidden="true" className="size-4" />
    Destinos
  </Link>
);

function StatusActions({ destination }: { destination: AdminDestination }) {
  const publish = usePublishDestinationMutation();
  const feature = useFeatureDestinationMutation();
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const published = destination.status === "published";

  return (
    <>
      <Badge tone={destinationStatusMeta[destination.status].tone} className="border-cream-200/30">
        {destinationStatusMeta[destination.status].label}
      </Badge>
      {published ? (
        <Button variant="onDark" size="sm" onClick={() => setConfirmUnpublish(true)}>
          <EyeOff aria-hidden="true" />
          Despublicar
        </Button>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          loading={publish.isPending}
          loadingText="Publicando…"
          onClick={() => publish.mutate({ id: destination.id, published: true }, { onSuccess: (updated) => toast.success(`${updated.name} está publicado no site.`) })}
        >
          <Eye aria-hidden="true" />
          Publicar
        </Button>
      )}
      <label className="inline-flex items-center gap-2 text-[0.95rem] font-medium text-cream-200">
        <Switch
          checked={destination.isFeatured}
          disabled={feature.isPending || (!published && !destination.isFeatured)}
          title={!published && !destination.isFeatured ? "Publique o destino antes de colocá-lo em destaque." : undefined}
          onCheckedChange={(next) =>
            feature.mutate(
              { id: destination.id, featured: next },
              { onSuccess: (updated) => toast.success(updated.isFeatured ? `${updated.name} agora está em destaque.` : `${updated.name} saiu dos destaques.`) },
            )
          }
        />
        Em destaque
      </label>
      <ConfirmDialog
        open={confirmUnpublish}
        onOpenChange={setConfirmUnpublish}
        title="Despublicar destino"
        description={<p>{destination.name} deixa de aparecer no mapa, na busca e na página pública até ser publicado de novo. Os anúncios ligados a ele continuam cadastrados.</p>}
        confirmLabel="Despublicar"
        pendingLabel="Despublicando…"
        pending={publish.isPending}
        onConfirm={() =>
          publish.mutate(
            { id: destination.id, published: false },
            {
              onSuccess: (updated) => toast.success(`${updated.name} voltou para rascunho.`),
              onSettled: () => setConfirmUnpublish(false),
            },
          )
        }
      />
    </>
  );
}

function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <Skeleton className="h-40 w-full rounded-sheet" />
      <div className="flex flex-col gap-4 rounded-card border border-cream-500/70 bg-cream-50 p-6">
        <Skeleton className="h-6 w-56" />
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
        <Skeleton className="h-28 w-full" />
      </div>
    </div>
  );
}

export function DestinationEditor({ id }: { id: string }) {
  const query = useAdminDestinationQuery(id);

  if (query.isPending) return <EditorSkeleton />;

  if (query.isError) {
    if (isApiError(query.error) && (query.error.status === 404 || query.error.status === 400)) {
      return (
        <NotFoundState
          title="Destino não encontrado"
          description="Ele pode ter sido removido ou o endereço está incompleto."
          action={
            <Link href="/admin/destinos" className={buttonVariants({ variant: "primary" })}>
              Voltar para destinos
            </Link>
          }
        />
      );
    }
    return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  }

  const destination = query.data;

  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="admin"
        breadcrumb={backLink}
        title={destination.name}
        description={
          <>
            {destination.municipality} · {destination.region.name} · {pluralize(destination.accommodationCount, "hospedagem", "hospedagens")} e{" "}
            {pluralize(destination.experienceCount, "experiência", "experiências")}. Atualizado em {formatDateTime(destination.updatedAt)}.
          </>
        }
        actions={<StatusActions destination={destination} />}
      />
      <DestinationForm destination={destination} />
      <DestinationPhotos destination={destination} />
      <DestinationPoints destination={destination} />
    </div>
  );
}
