"use client";

import type { Photo } from "@viajar/contracts";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type KeyboardEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";

interface PhotoGalleryProps {
  photos: Photo[];
  title: string;
  fallback: string;
  className?: string;
}

export function PhotoGallery({ photos, title, fallback, className }: PhotoGalleryProps) {
  const reduceMotion = useReducedMotion();
  const sorted = [...photos].sort((a, b) => a.sortOrder - b.sortOrder);
  const list: Photo[] = sorted.length > 0 ? sorted : [{ id: "fallback", url: fallback, alt: title, sortOrder: 0 }];
  const [index, setIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState(1);
  const current = index === null ? null : list[index];
  const [lead, ...rest] = list;
  const thumbs = rest.slice(0, 4);

  function go(step: number) {
    setDirection(step);
    setIndex((value) => (value === null ? 0 : (value + step + list.length) % list.length));
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === "ArrowRight") go(1);
    if (event.key === "ArrowLeft") go(-1);
  }

  if (!lead) return null;

  return (
    <>
      <div className={cn("grid gap-2.5", thumbs.length > 0 ? "md:grid-cols-[2fr_1fr]" : "", className)}>
        <button
          type="button"
          onClick={() => setIndex(0)}
          className="group relative overflow-hidden rounded-card border border-cream-500/80 bg-cream-300 shadow-[var(--shadow-paper)] outline-none focus-visible:ring-4 focus-visible:ring-petrol-700/40"
          aria-label={`Ampliar foto: ${lead.alt}`}
        >
          <img src={lead.url} alt={lead.alt} className={cn("size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]", thumbs.length > 0 ? "aspect-[16/10]" : "aspect-[16/10] md:aspect-[21/9]")} />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-pill bg-forest-900/85 px-3 py-1.5 text-[0.9rem] font-medium text-cream-100">
            <Expand aria-hidden="true" className="size-4" />
            {list.length > 1 ? `Ver ${list.length} fotos` : "Ampliar"}
          </span>
        </button>
        {thumbs.length > 0 ? (
          <div className="grid grid-cols-4 gap-2.5 md:grid-cols-2">
            {thumbs.map((photo, offset) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setIndex(offset + 1)}
                className="group overflow-hidden rounded-sm border border-cream-500/80 bg-cream-300 outline-none focus-visible:ring-4 focus-visible:ring-petrol-700/40"
                aria-label={`Ampliar foto: ${photo.alt}`}
              >
                <img src={photo.url} alt={photo.alt} loading="lazy" className="aspect-square size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <Dialog open={index !== null} onOpenChange={(open) => (open ? null : setIndex(null))}>
        <DialogContent className="max-w-5xl gap-3 p-3 sm:p-4" onKeyDown={handleKey}>
          <DialogTitle className="sr-only">Fotos de {title}</DialogTitle>
          <DialogDescription className="sr-only">Use as setas do teclado para passar as fotos.</DialogDescription>
          <div className="flex min-h-10 items-center justify-between gap-3 px-1 pr-12">
            <p className="text-[0.98rem] text-ink-soft">{current?.alt}</p>
            <p className="shrink-0 text-[0.9rem] text-ink-muted" aria-live="polite">
              {index === null ? "" : `${index + 1} de ${list.length}`}
            </p>
          </div>
          <div className="relative overflow-hidden rounded-card bg-forest-950">
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              {current ? (
                <motion.img
                  key={current.id}
                  src={current.url}
                  alt={current.alt}
                  custom={direction}
                  initial={reduceMotion ? false : { opacity: 0, x: direction * 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * -40 }}
                  transition={{ duration: 0.25 }}
                  className="mx-auto max-h-[72dvh] w-full object-contain"
                />
              ) : null}
            </AnimatePresence>
            {list.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Foto anterior"
                  className="absolute left-2 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/90 text-forest-900 shadow-[0_2px_6px_rgb(0_0_0/0.3)] hover:bg-cream-50"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Próxima foto"
                  className="absolute right-2 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/90 text-forest-900 shadow-[0_2px_6px_rgb(0_0_0/0.3)] hover:bg-cream-50"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                </button>
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
