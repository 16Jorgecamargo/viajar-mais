"use client";

import type { PublicItineraryListItem } from "@viajar/contracts";
import { CalendarDays, MapPin } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { artAssets } from "@/components/art/assets";
import { formatShortDate, pluralize } from "@/lib/format";

export function JournalCard({ itinerary, index }: { itinerary: PublicItineraryListItem; index: number }) {
  const reduceMotion = useReducedMotion();
  const tilt = index % 3 === 0 ? -1.2 : index % 3 === 1 ? 0.8 : -0.4;
  return (
    <motion.article
      initial={false}
      whileHover={reduceMotion ? undefined : { y: -4, rotate: 0 }}
      style={{ rotate: reduceMotion ? 0 : tilt }}
      transition={{ duration: 0.22 }}
      className="group relative flex h-full overflow-hidden rounded-r-card rounded-l-sm shadow-[var(--shadow-paper)] focus-within:shadow-[var(--shadow-lift)] hover:shadow-[var(--shadow-lift)]"
    >
      <span aria-hidden="true" className="relief-forest w-4 shrink-0 shadow-[inset_-3px_0_4px_rgb(0_0_0/0.35)]" />
      <div className="paper-light relative flex flex-1 flex-col gap-3 border border-l-0 border-cream-500/80 p-5 pb-6">
        <span aria-hidden="true" className="absolute inset-y-0 left-3 border-l border-dashed border-terracotta-600/30" />
        <img src={artAssets.stamp} alt="" aria-hidden="true" className="pointer-events-none absolute -right-3 -top-3 w-20 rotate-12 opacity-80" />
        <p className="pl-3 text-[0.82rem] font-semibold uppercase tracking-[0.14em] text-terracotta-700">Diário de {itinerary.authorFirstName}</p>
        <h3 className="pl-3 pr-12 font-display text-[1.55rem] leading-tight text-forest-900">
          <Link
            href={`/roteiros/${itinerary.slug}`}
            className="outline-none after:absolute after:inset-0 after:z-10 focus-visible:after:outline focus-visible:after:outline-3 focus-visible:after:outline-petrol-700"
          >
            {itinerary.title}
          </Link>
        </h3>
        <div className="flex flex-col gap-1.5 pl-3 text-[0.95rem] text-ink-soft">
          {itinerary.destination ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-4 text-terracotta-700" />
              {itinerary.destination.name}
            </span>
          ) : null}
          {itinerary.startDate && itinerary.endDate ? (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden="true" className="size-4 text-moss-700" />
              {formatShortDate(itinerary.startDate)} a {formatShortDate(itinerary.endDate)}
            </span>
          ) : null}
        </div>
        <p className="mt-auto border-t border-dashed border-cream-500 pl-3 pt-3 text-[0.92rem] font-medium text-ink-muted">
          {pluralize(itinerary.dayCount, "dia", "dias")} · {pluralize(itinerary.itemCount, "parada", "paradas")}
        </p>
      </div>
    </motion.article>
  );
}
