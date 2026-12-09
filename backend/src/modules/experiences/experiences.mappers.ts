import {
  CancellationPolicy,
  ExperienceCard,
  ListingStatus,
  PartnerExperience,
  PartnerExperienceSummary,
  PartnerSession,
  Photo,
  PublicSession,
  SessionStatus,
} from '@viajar/contracts';
import { toIso } from '../catalog/calendar';
import { sortPhotos, toCategoryRef, toPhotoView } from '../catalog/catalog.mappers';
import { ExperienceSession } from './entities/experience-session.entity';
import { Experience } from './entities/experience.entity';
import { ExperienceCardRow } from './experience-search.repository';
import { seatsLeft } from './session-planning';

export function toExperienceCard(row: ExperienceCardRow, cover: Photo | null): ExperienceCard {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    coverPhoto: cover,
    destination: { id: row.destination_id, slug: row.destination_slug, name: row.destination_name },
    region: { code: row.region_code, name: row.region_name },
    category: { id: row.category_id, slug: row.category_slug, name: row.category_name, icon: row.category_icon },
    durationMinutes: Number(row.duration_minutes),
    pricePerPersonCents: Number(row.price_per_person_cents),
    fromPriceCents: Number(row.from_price),
    maxCapacity: Number(row.max_capacity),
    ratingAvg: Number(row.rating_avg),
    ratingCount: Number(row.rating_count),
  };
}

export function effectivePrice(session: ExperienceSession, experience: Pick<Experience, 'pricePerPersonCents'>): number {
  return session.priceCents ?? experience.pricePerPersonCents;
}

export function toPublicSession(session: ExperienceSession, experience: Pick<Experience, 'pricePerPersonCents'>): PublicSession {
  return {
    id: session.id,
    startsAt: toIso(session.startsAt),
    endsAt: toIso(session.endsAt),
    capacity: session.capacity,
    seatsLeft: seatsLeft(session),
    priceCents: effectivePrice(session, experience),
  };
}

export function toPartnerSession(session: ExperienceSession, experience: Pick<Experience, 'pricePerPersonCents'>): PartnerSession {
  return {
    id: session.id,
    experienceId: session.experienceId,
    startsAt: toIso(session.startsAt),
    endsAt: toIso(session.endsAt),
    capacity: session.capacity,
    reservedSeats: session.reservedSeats,
    seatsLeft: seatsLeft(session),
    priceCents: session.priceCents,
    effectivePriceCents: effectivePrice(session, experience),
    status: session.status as SessionStatus,
  };
}

export function toPartnerExperience(experience: Experience): PartnerExperience {
  return {
    id: experience.id,
    partnerId: experience.partnerId,
    slug: experience.slug,
    name: experience.name,
    summary: experience.summary,
    description: experience.description,
    meetingPoint: experience.meetingPoint,
    durationMinutes: experience.durationMinutes,
    pricePerPersonCents: experience.pricePerPersonCents,
    maxCapacity: experience.maxCapacity,
    minAge: experience.minAge,
    included: experience.included,
    cancellationPolicy: experience.cancellationPolicy as CancellationPolicy,
    status: experience.status as ListingStatus,
    rejectionReason: experience.rejectionReason,
    destination: { id: experience.destination.id, slug: experience.destination.slug, name: experience.destination.name },
    region: { code: experience.destination.region.code, name: experience.destination.region.name },
    category: toCategoryRef(experience.category),
    photos: sortPhotos(experience.photos).map(toPhotoView),
    ratingAvg: Number(experience.ratingAvg),
    ratingCount: experience.ratingCount,
    bookingCount: experience.bookingCount,
    createdAt: toIso(experience.createdAt),
    updatedAt: toIso(experience.updatedAt),
  };
}

export function toPartnerExperienceSummary(
  experience: Experience & { upcomingSessions?: number },
  cover: Photo | null,
): PartnerExperienceSummary {
  return {
    id: experience.id,
    slug: experience.slug,
    name: experience.name,
    status: experience.status as ListingStatus,
    rejectionReason: experience.rejectionReason,
    coverPhoto: cover,
    destination: { id: experience.destination.id, slug: experience.destination.slug, name: experience.destination.name },
    category: toCategoryRef(experience.category),
    pricePerPersonCents: experience.pricePerPersonCents,
    upcomingSessions: experience.upcomingSessions ?? 0,
    ratingAvg: Number(experience.ratingAvg),
    ratingCount: experience.ratingCount,
    updatedAt: toIso(experience.updatedAt),
  };
}
