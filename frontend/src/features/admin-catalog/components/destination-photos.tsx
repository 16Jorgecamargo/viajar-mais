"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { AdminDestination, Photo } from "@viajar/contracts";
import { ArrowLeft, ArrowRight, GripVertical, ImagePlus, Star, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { SectionCard } from "@/components/admin/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { useDeleteDestinationPhotoMutation, useReorderDestinationPhotosMutation, useUpdateDestinationMutation, useUploadDestinationPhotoMutation } from "../hooks";

const MAX_PHOTOS = 20;
const MAX_BYTES = 5 * 1024 * 1024;
const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];

interface PhotoTileProps {
  photo: Photo;
  index: number;
  total: number;
  isCover: boolean;
  busy: boolean;
  onMove: (from: number, to: number) => void;
  onCover: (photo: Photo) => void;
  onDelete: (photo: Photo) => void;
}

function PhotoTile({ photo, index, total, isCover, busy, onMove, onCover, onDelete }: PhotoTileProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: photo.id, disabled: busy });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("flex flex-col overflow-hidden rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]", isDragging && "relative z-10 shadow-[var(--shadow-float)]")}
    >
      <div className="relative aspect-[4/3] bg-cream-200">
        <img src={photo.url} alt={photo.alt} className="size-full object-cover" loading="lazy" />
        <span className="absolute left-2 top-2 rounded-pill bg-forest-900/85 px-2 py-0.5 text-[0.82rem] font-semibold text-cream-100">{index + 1}</span>
        {isCover ? (
          <Badge tone="forest" className="absolute right-2 top-2">
            <Star aria-hidden="true" />
            Capa
          </Badge>
        ) : null}
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Arrastar foto ${index + 1} para reordenar`}
          className="absolute bottom-2 left-2 inline-flex size-9 cursor-grab items-center justify-center rounded-full bg-cream-50/90 text-forest-900 shadow-sm active:cursor-grabbing"
        >
          <GripVertical aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="line-clamp-2 text-[0.9rem] text-ink-soft" title={photo.alt}>
          {photo.alt || <span className="text-ink-muted">Sem descrição</span>}
        </p>
        <div className="mt-auto flex items-center justify-between gap-1">
          <div className="flex gap-0.5">
            <IconButton label={`Mover foto ${index + 1} para antes`} size="sm" disabled={busy || index === 0} onClick={() => onMove(index, index - 1)}>
              <ArrowLeft />
            </IconButton>
            <IconButton label={`Mover foto ${index + 1} para depois`} size="sm" disabled={busy || index === total - 1} onClick={() => onMove(index, index + 1)}>
              <ArrowRight />
            </IconButton>
          </div>
          <div className="flex gap-0.5">
            <IconButton label={isCover ? "Esta foto já é a capa" : `Usar foto ${index + 1} como capa`} size="sm" disabled={busy || isCover} onClick={() => onCover(photo)}>
              <Star />
            </IconButton>
            <IconButton label={`Excluir foto ${index + 1}`} size="sm" disabled={busy} onClick={() => onDelete(photo)} className="text-danger-600 hover:bg-danger-100">
              <Trash2 />
            </IconButton>
          </div>
        </div>
      </div>
    </li>
  );
}

function UploadForm({ destinationId, disabled }: { destinationId: string; disabled: boolean }) {
  const fileId = useId();
  const altId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const upload = useUploadDestinationPhotoMutation(destinationId);

  const pick = (next: File | undefined) => {
    setError(null);
    if (!next) {
      setFile(null);
      return;
    }
    if (!acceptedTypes.includes(next.type)) {
      setError("Use uma imagem JPG, PNG ou WebP.");
      setFile(null);
      return;
    }
    if (next.size > MAX_BYTES) {
      setError("A imagem passa de 5 MB. Reduza o tamanho e tente de novo.");
      setFile(null);
      return;
    }
    setFile(next);
  };

  const send = () => {
    if (!file) {
      setError("Escolha uma imagem para enviar.");
      return;
    }
    setError(null);
    setProgress(0);
    upload.mutate(
      { file, alt: alt.trim(), onProgress: setProgress },
      {
        onSuccess: () => {
          toast.success("Foto enviada.");
          setFile(null);
          setAlt("");
          if (inputRef.current) inputRef.current.value = "";
        },
        onError: (uploadError) => setError(errorMessage(uploadError)),
        onSettled: () => setProgress(null),
      },
    );
  };

  return (
    <div className="flex flex-col gap-3 rounded-field border border-dashed border-cream-600/60 bg-cream-100/70 p-4">
      <FormAlert message={error} />
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor={fileId}>Imagem</Label>
          <input
            ref={inputRef}
            id={fileId}
            type="file"
            accept={acceptedTypes.join(",")}
            disabled={disabled || upload.isPending}
            onChange={(event) => pick(event.target.files?.[0])}
            className="block w-full min-w-0 text-[0.95rem] text-ink-soft file:mr-3 file:h-10 file:cursor-pointer file:rounded-pill file:border file:border-cream-500 file:bg-cream-50 file:px-4 file:font-medium file:text-forest-900 hover:file:bg-cream-200"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor={altId}>Descrição da foto</Label>
          <Input id={altId} value={alt} maxLength={300} onChange={(event) => setAlt(event.target.value)} placeholder="O que aparece na imagem" disabled={disabled || upload.isPending} />
        </div>
        <Button variant="secondary" onClick={send} loading={upload.isPending} loadingText={progress !== null ? `Enviando ${progress}%` : "Enviando…"} disabled={disabled}>
          <ImagePlus aria-hidden="true" />
          Enviar foto
        </Button>
      </div>
      <p className="text-[0.88rem] text-ink-muted">JPG, PNG ou WebP até 5 MB. Máximo de {MAX_PHOTOS} fotos por destino.</p>
    </div>
  );
}

export function DestinationPhotos({ destination }: { destination: AdminDestination }) {
  const reorder = useReorderDestinationPhotosMutation(destination.id);
  const remove = useDeleteDestinationPhotoMutation(destination.id);
  const setCover = useUpdateDestinationMutation(destination.id);
  const [pendingOrder, setPendingOrder] = useState<string[] | null>(null);
  const [removing, setRemoving] = useState<Photo | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const sorted = [...destination.photos].sort((a, b) => a.sortOrder - b.sortOrder);
  const byId = new Map(sorted.map((photo) => [photo.id, photo]));
  const photos = pendingOrder ? pendingOrder.map((id) => byId.get(id)).filter((photo): photo is Photo => Boolean(photo)) : sorted;
  const busy = reorder.isPending || remove.isPending || setCover.isPending;

  const commit = (next: Photo[]) => {
    const ids = next.map((photo) => photo.id);
    setPendingOrder(ids);
    reorder.mutate(ids, {
      onSuccess: () => toast.success("Ordem das fotos salva."),
      onSettled: () => setPendingOrder(null),
    });
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length) return;
    commit(arrayMove(photos, from, to));
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = photos.findIndex((photo) => photo.id === active.id);
    const to = photos.findIndex((photo) => photo.id === over.id);
    if (from >= 0 && to >= 0) commit(arrayMove(photos, from, to));
  };

  return (
    <SectionCard title="Fotos" description="Arraste pela alça ou use as setas para mudar a ordem. A primeira foto abre a galeria do destino.">
      {photos.length === 0 ? (
        <EmptyState compact title="Nenhuma foto ainda" description="Envie fotos do lugar para ilustrar a página do destino." />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={photos.map((photo) => photo.id)} strategy={rectSortingStrategy}>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {photos.map((photo, index) => (
                <PhotoTile
                  key={photo.id}
                  photo={photo}
                  index={index}
                  total={photos.length}
                  isCover={destination.coverImage === photo.url}
                  busy={busy}
                  onMove={move}
                  onCover={(target) => setCover.mutate({ coverImage: target.url }, { onSuccess: () => toast.success("Capa atualizada."), onError: (coverError) => toast.error(errorMessage(coverError)) })}
                  onDelete={setRemoving}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      <UploadForm destinationId={destination.id} disabled={photos.length >= MAX_PHOTOS} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Excluir foto"
        description={<p>A foto sai da galeria do destino e não pode ser recuperada. {removing && destination.coverImage === removing.url ? "Ela é a capa atual; escolha outra capa depois." : null}</p>}
        confirmLabel="Excluir foto"
        pendingLabel="Excluindo…"
        pending={remove.isPending}
        onConfirm={() => {
          if (!removing) return;
          remove.mutate(removing.id, {
            onSuccess: () => toast.success("Foto excluída."),
            onSettled: () => setRemoving(null),
          });
        }}
      />
    </SectionCard>
  );
}
