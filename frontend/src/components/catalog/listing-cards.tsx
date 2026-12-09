"use client";

import type { AccommodationCard, ExperienceCard } from "@viajar/contracts";
import { Clock3, MapPin, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { Card, CardMedia } from "@/components/ui/card";
import { RatingStars } from "@/components/ui/rating-stars";
import { formatCents, pluralize } from "@/lib/format";
import { formatDuration } from "./listing-format";

const fallbackStay = "/assets/images/journey/card-chalet-forest.webp";
const fallbackExperience = "/assets/images/journey/experience-trail.webp";

interface ShellProps {
  href: string;
  image: string;
  imageAlt: string;
  tag: string;
  title: string;
  place: string;
  rating: number;
  ratingCount: number;
  favorite: ReactNode;
  meta: ReactNode;
  price: ReactNode;
}

function ListingCardShell({ href, image, imageAlt, tag, title, place, rating, ratingCount, favorite, meta, price }: ShellProps) {
  return (
    <Card interactive className="group h-full">
      <CardMedia src={image} alt={imageAlt} aspect="aspect-[5/4]">
        <span className="absolute left-3 top-3 rounded-xs bg-forest-900/85 px-2.5 py-1 text-[0.8rem] font-semibold uppercase tracking-wide text-cream-100 shadow-[0_2px_4px_rgb(0_0_0/0.25)]">
          {tag}
        </span>
        <div className="absolute right-3 top-3 z-20">{favorite}</div>
      </CardMedia>
      <div className="flex flex-1 flex-col gap-2 px-5 pb-5 pt-1">
        <p className="flex items-center gap-1.5 text-[0.95rem] text-ink-muted">
          <MapPin aria-hidden="true" className="size-4 shrink-0 text-terracotta-700" />
          <span className="truncate">{place}</span>
        </p>
        <h3 className="font-serif text-[1.3rem] font-bold leading-snug text-forest-900">
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:z-10 after:rounded-card focus-visible:after:outline focus-visible:after:outline-3 focus-visible:after:outline-petrol-700"
          >
            {title}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.95rem] text-ink-soft">
          {ratingCount > 0 ? <RatingStars value={rating} count={ratingCount} /> : <span className="text-ink-muted">Ainda sem avaliações</span>}
          {meta}
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-dashed border-cream-500 pt-3">{price}</div>
      </div>
    </Card>
  );
}

export function AccommodationResultCard({ item, stayQuery = "" }: { item: AccommodationCard; stayQuery?: string }) {
  const nights = item.stayNights;
  return (
    <ListingCardShell
      href={`/hospedagens/${item.slug}${stayQuery}`}
      image={item.coverPhoto?.url ?? fallbackStay}
      imageAlt={item.coverPhoto?.alt ?? item.name}
      tag={item.category.name}
      title={item.name}
      place={`${item.destination.name} · ${item.region.name}`}
      rating={item.ratingAvg}
      ratingCount={item.ratingCount}
      favorite={<FavoriteButton target="accommodation" id={item.id} name={item.name} />}
      meta={
        item.amenities.length > 0 ? (
          <span className="truncate text-ink-muted">
            {item.amenities
              .slice(0, 2)
              .map((amenity) => amenity.name)
              .join(" · ")}
          </span>
        ) : null
      }
      price={
        item.fromPriceCents !== null ? (
          <p className="flex flex-col leading-tight">
            <span className="text-[0.85rem] text-ink-muted">{nights ? `Total para ${pluralize(nights, "noite", "noites")}` : "A partir de"}</span>
            <span className="font-serif text-[1.35rem] font-bold text-terracotta-800">
              {formatCents(item.fromPriceCents)}
              {nights ? null : <span className="ml-1 font-sans text-[0.9rem] font-normal text-ink-muted">/ noite</span>}
            </span>
          </p>
        ) : (
          <p className="text-[0.95rem] font-medium text-ink-muted">Sem vagas para o período</p>
        )
      }
    />
  );
}

export function ExperienceResultCard({ item }: { item: ExperienceCard }) {
  return (
    <ListingCardShell
      href={`/experiencias/${item.slug}`}
      image={item.coverPhoto?.url ?? fallbackExperience}
      imageAlt={item.coverPhoto?.alt ?? item.name}
      tag={item.category.name}
      title={item.name}
      place={`${item.destination.name} · ${item.region.name}`}
      rating={item.ratingAvg}
      ratingCount={item.ratingCount}
      favorite={<FavoriteButton target="experience" id={item.id} name={item.name} />}
      meta={
        <span className="inline-flex items-center gap-3 text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Clock3 aria-hidden="true" className="size-4" />
            {formatDuration(item.durationMinutes)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users aria-hidden="true" className="size-4" />
            até {item.maxCapacity}
          </span>
        </span>
      }
      price={
        <p className="flex flex-col leading-tight">
          <span className="text-[0.85rem] text-ink-muted">A partir de</span>
          <span className="font-serif text-[1.35rem] font-bold text-terracotta-800">
            {formatCents(item.fromPriceCents)}
            <span className="ml-1 font-sans text-[0.9rem] font-normal text-ink-muted">/ pessoa</span>
          </span>
        </p>
      }
    />
  );
}
