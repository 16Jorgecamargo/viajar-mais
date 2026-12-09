"use client";

import type { ListingStatus, Photo } from "@viajar/contracts";
import { CircleAlert, ImageOff, Star } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ListingStatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelative } from "@/lib/format";

interface ListingRowProps {
  href: string;
  name: string;
  status: ListingStatus;
  rejectionReason: string | null;
  coverPhoto: Photo | null;
  subtitle: string;
  facts: ReactNode[];
  ratingAvg: number;
  ratingCount: number;
  updatedAt: string;
  actions: ReactNode;
}

export function ListingRow({ href, name, status, rejectionReason, coverPhoto, subtitle, facts, ratingAvg, ratingCount, updatedAt, actions }: ListingRowProps) {
  return (
    <li className="group relative flex flex-col gap-4 rounded-card border border-cream-500/80 bg-cream-50 p-3 shadow-[var(--shadow-paper)] transition-shadow hover:shadow-[var(--shadow-lift)] sm:flex-row sm:items-center sm:p-4">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[1rem_1rem_1rem_0.35rem] bg-cream-300 sm:w-36">
        {coverPhoto ? (
          <img src={coverPhoto.url} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <div className="grid size-full place-items-center text-ink-muted">
            <ImageOff aria-hidden="true" className="size-7" />
            <span className="sr-only">Sem foto de capa</span>
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <ListingStatusBadge status={status} />
          <span className="text-[0.88rem] text-ink-muted">Atualizado {formatRelative(updatedAt)}</span>
        </div>
        <h3 className="truncate font-serif text-[1.3rem] font-bold leading-tight text-forest-900">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none">
            {name}
          </Link>
        </h3>
        <p className="truncate text-[0.98rem] text-ink-soft">{subtitle}</p>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.93rem] text-ink-muted">
          {facts.map((fact, index) => (
            <li key={index}>{fact}</li>
          ))}
          <li className="inline-flex items-center gap-1">
            <Star aria-hidden="true" className="size-3.5 fill-orange-500 text-orange-500" />
            {ratingCount > 0 ? `${ratingAvg.toFixed(1).replace(".", ",")} (${ratingCount})` : "Sem avaliações"}
          </li>
        </ul>
        {status === "rejected" && rejectionReason ? (
          <p className="mt-1 flex items-start gap-1.5 rounded-field bg-danger-100 px-3 py-2 text-[0.93rem] text-danger-700">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              <strong className="font-semibold">Motivo da recusa:</strong> {rejectionReason}
            </span>
          </p>
        ) : null}
      </div>
      <div className="relative z-10 flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">{actions}</div>
    </li>
  );
}

export function ListingRowSkeleton() {
  return (
    <li aria-hidden="true" className="flex flex-col gap-4 rounded-card border border-cream-500/70 bg-cream-50 p-4 sm:flex-row sm:items-center">
      <Skeleton className="aspect-[4/3] w-full rounded-[1rem] sm:w-36" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </li>
  );
}
