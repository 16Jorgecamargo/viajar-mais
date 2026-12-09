"use client";

import type { DestinationCard as DestinationCardData } from "@viajar/contracts";
import { BedDouble, Tent } from "lucide-react";
import Link from "next/link";
import { Card, CardMedia } from "@/components/ui/card";
import { pluralize } from "@/lib/format";

const fallbackCover = "/assets/images/journey/card-chalet-forest.webp";

export function DestinationCard({ destination }: { destination: DestinationCardData }) {
  return (
    <Card interactive className="group h-full">
      <CardMedia src={destination.coverImage ?? fallbackCover} alt={`Ilustração de ${destination.name}`} aspect="aspect-[4/3]">
        <span className="absolute left-3 top-3 rotate-[-2deg] rounded-xs bg-cream-50/95 px-2.5 py-1 text-[0.82rem] font-semibold text-terracotta-800 shadow-[0_2px_4px_rgb(40_20_4/0.25)]">
          {destination.region.name}
        </span>
      </CardMedia>
      <div className="flex flex-1 flex-col gap-2 px-5 pb-5 pt-1">
        <h3 className="font-serif text-[1.35rem] font-bold leading-snug text-forest-900">
          <Link
            href={`/destinos/${destination.slug}`}
            className="outline-none after:absolute after:inset-0 after:z-10 after:rounded-card focus-visible:after:outline focus-visible:after:outline-3 focus-visible:after:outline-petrol-700"
          >
            {destination.name}
          </Link>
        </h3>
        {destination.summary ? <p className="line-clamp-2 text-[0.98rem] text-ink-soft">{destination.summary}</p> : null}
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-dashed border-cream-500 pt-3 text-[0.92rem] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <BedDouble aria-hidden="true" className="size-4 text-moss-700" />
            {pluralize(destination.accommodationCount, "hospedagem", "hospedagens")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Tent aria-hidden="true" className="size-4 text-moss-700" />
            {pluralize(destination.experienceCount, "experiência", "experiências")}
          </span>
        </div>
      </div>
    </Card>
  );
}
