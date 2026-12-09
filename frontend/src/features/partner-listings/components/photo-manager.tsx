"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Photo } from "@viajar/contracts";
import { CircleAlert, GripVertical, ImagePlus, Star, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/partner/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { useDeletePhotoMutation, usePhotosQuery, useReorderPhotosMutation, useUploadPhotoMutation } from "../hooks";
import type { ListingKind } from "../keys";

const MAX_PHOTOS = 20;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

interface UploadItem {
  key: string;
  name: string;
  progress: number;
  error: string | null;
}

function SortablePhoto({ photo, index, onDelete, onMakeCover, busy }: { photo: Photo; index: number; onDelete: (photo: Photo) => void; onMakeCover: (photo: Photo) => void; busy: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: photo.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative overflow-hidden rounded-[1rem_1rem_1rem_0.35rem] border border-cream-500 bg-cream-300 shadow-[var(--shadow-paper)]",
        isDragging && "z-20 shadow-[var(--shadow-float)] ring-4 ring-moss-600/30",
      )}
    >
      <img src={photo.url} alt={photo.alt} className="aspect-[4/3] w-full object-cover" draggable={false} />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2">
        {index === 0 ? <Badge tone="forest">Capa</Badge> : <span className="rounded-xs bg-cream-50/90 px-2 py-0.5 text-[0.85rem] font-semibold text-ink-soft">{index + 1}</span>}
        <div className="flex gap-1.5">
          {index > 0 ? (
            <IconButton label={`Usar foto ${index + 1} como capa`} size="sm" variant="paper" disabled={busy} onClick={() => onMakeCover(photo)}>
              <Star aria-hidden="true" />
            </IconButton>
          ) : null}
          <IconButton label={`Excluir foto ${index + 1}`} size="sm" variant="paper" onClick={() => onDelete(photo)}>
            <Trash2 aria-hidden="true" />
          </IconButton>
        </div>
      </div>
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Mover foto ${index + 1}. Use as setas para reordenar e espaço para soltar.`}
        className="absolute inset-x-2 bottom-2 flex h-9 cursor-grab touch-none items-center justify-center gap-1.5 rounded-pill bg-forest-900/80 text-[0.9rem] font-medium text-cream-100 opacity-100 transition-opacity active:cursor-grabbing sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <GripVertical aria-hidden="true" className="size-4" />
        Arrastar
      </button>
    </li>
  );
}

export function PhotoManager({ kind, listingId }: { kind: ListingKind; listingId: string }) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const reduceMotion = useReducedMotion();
  const query = usePhotosQuery(kind, listingId);
  const upload = useUploadPhotoMutation(kind, listingId);
  const reorder = useReorderPhotosMutation(kind, listingId);
  const remove = useDeletePhotoMutation(kind, listingId);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [toDelete, setToDelete] = useState<Photo | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const photos = query.data?.data ?? [];
  const uploading = uploads.some((item) => item.progress < 100 && !item.error);

  const updateUpload = (key: string, patch: Partial<UploadItem>) =>
    setUploads((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      toast.error(`Cada anúncio pode ter no máximo ${MAX_PHOTOS} fotos.`);
      return;
    }
    const accepted = files.slice(0, room);
    if (files.length > room) toast.warning(`Só cabem mais ${room} fotos. As demais foram ignoradas.`);
    const items: UploadItem[] = accepted.map((file, index) => ({
      key: `${Date.now()}-${index}-${file.name}`,
      name: file.name,
      progress: 0,
      error: !ACCEPTED.includes(file.type) ? "Formato não aceito. Envie JPEG, PNG ou WebP." : file.size > MAX_BYTES ? "A foto passa de 5 MB." : null,
    }));
    setUploads((current) => [...current.filter((item) => item.error === null && item.progress < 100), ...items]);
    for (const [index, file] of accepted.entries()) {
      const item = items[index];
      if (!item || item.error) continue;
      try {
        await upload.mutateAsync({ file, onProgress: (progress) => updateUpload(item.key, { progress: Math.min(progress, 99) }) });
        updateUpload(item.key, { progress: 100 });
      } catch (error) {
        updateUpload(item.key, { error: errorMessage(error) });
      }
    }
    setUploads((current) => current.filter((entry) => entry.error !== null));
    if (inputRef.current) inputRef.current.value = "";
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragOver(false);
    void handleFiles(event.dataTransfer.files);
  };

  const saveOrder = (next: string[], coverChanged: boolean) => {
    reorder.mutate(next, {
      onSuccess: () => toast.success(coverChanged ? "Nova foto de capa definida." : "Ordem das fotos salva."),
      onError: (error) => toast.error(`${errorMessage(error)} A ordem anterior foi mantida.`),
    });
  };

  const makeCover = (photo: Photo) => saveOrder([photo.id, ...photos.filter((item) => item.id !== photo.id).map((item) => item.id)], true);

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = photos.findIndex((photo) => photo.id === active.id);
    const to = photos.findIndex((photo) => photo.id === over.id);
    if (from < 0 || to < 0) return;
    saveOrder(arrayMove(photos, from, to).map((photo) => photo.id), to === 0);
  };

  if (query.isPending) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3" aria-busy="true">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="aspect-[4/3] rounded-[1rem]" />
        ))}
      </div>
    );
  }
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} compact />;

  return (
    <div className="flex flex-col gap-5">
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed px-6 py-8 text-center transition-colors",
          dragOver ? "border-moss-600 bg-moss-100/70" : "border-cream-600/70 bg-cream-100/60 hover:border-moss-600/70 hover:bg-cream-100",
          photos.length >= MAX_PHOTOS && "pointer-events-none opacity-60",
        )}
      >
        <ImagePlus aria-hidden="true" className="size-8 text-moss-700" />
        <span className="font-serif text-lg font-bold text-forest-900">Arraste fotos para cá ou clique para escolher</span>
        <span className="text-[0.95rem] text-ink-muted">
          JPEG, PNG ou WebP, até 5 MB cada. {photos.length}/{MAX_PHOTOS} fotos.
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={ACCEPTED.join(",")}
          className="sr-only"
          disabled={photos.length >= MAX_PHOTOS || uploading}
          onChange={(event) => void handleFiles(event.target.files)}
        />
      </label>

      <AnimatePresence initial={false}>
        {uploads.length > 0 ? (
          <motion.ul
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-col gap-2 overflow-hidden"
            aria-label="Envios em andamento"
          >
            {uploads.map((item) => (
              <li key={item.key} className="flex flex-col gap-1.5 rounded-field border border-cream-500 bg-cream-50 px-4 py-2.5">
                <div className="flex items-center justify-between gap-3 text-[0.95rem]">
                  <span className="truncate font-medium text-forest-900">{item.name}</span>
                  {item.error ? (
                    <button type="button" onClick={() => setUploads((current) => current.filter((entry) => entry.key !== item.key))} className="shrink-0 text-[0.9rem] font-semibold text-petrol-700 underline underline-offset-4">
                      Dispensar
                    </button>
                  ) : (
                    <span className="shrink-0 tabular-nums text-ink-muted">{item.progress}%</span>
                  )}
                </div>
                {item.error ? (
                  <p className="flex items-center gap-1.5 text-[0.92rem] text-danger-700">
                    <CircleAlert aria-hidden="true" className="size-4" />
                    {item.error}
                  </p>
                ) : (
                  <div className="h-2 overflow-hidden rounded-pill bg-cream-300" role="progressbar" aria-valuenow={item.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Enviando ${item.name}`}>
                    <div className="h-full rounded-pill bg-moss-600 transition-[width] duration-200" style={{ width: `${item.progress}%` }} />
                  </div>
                )}
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>

      {photos.length === 0 ? (
        <EmptyState compact title="Nenhuma foto ainda" description="Anúncios com pelo menos cinco fotos claras recebem mais reservas. A primeira foto vira a capa." />
      ) : (
        <>
          <p className="text-[0.95rem] text-ink-muted">Arraste para mudar a ordem ou use a estrela para escolher a capa. A primeira foto é a capa do anúncio.</p>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={photos.map((photo) => photo.id)} strategy={rectSortingStrategy}>
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3" aria-busy={reorder.isPending || undefined}>
                {photos.map((photo, index) => (
                  <SortablePhoto key={photo.id} photo={photo} index={index} onDelete={setToDelete} onMakeCover={makeCover} busy={reorder.isPending} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Excluir esta foto?"
        description="A foto sai do anúncio na hora. Se for a capa, a próxima foto da lista assume o lugar."
        confirmLabel="Excluir foto"
        pendingLabel="Excluindo…"
        tone="danger"
        pending={remove.isPending}
        onConfirm={() => {
          if (!toDelete) return;
          remove.mutate(toDelete.id, {
            onSuccess: () => {
              setToDelete(null);
              toast.success("Foto excluída.");
            },
            onError: () => setToDelete(null),
          });
        }}
      >
        {toDelete ? <img src={toDelete.url} alt={toDelete.alt} className="aspect-[4/3] w-full rounded-field object-cover" /> : null}
      </ConfirmDialog>
    </div>
  );
}
