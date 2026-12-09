import {
  AccommodationCard,
  CancellationPolicy,
  ListingStatus,
  PartnerAccommodation,
  PartnerAccommodationSummary,
  PartnerUnit,
  Photo,
} from '@viajar/contracts';
import { toIso } from '../catalog/calendar';
import { sortByName, sortPhotos, toAmenityView, toCategoryRef, toPhotoView } from '../catalog/catalog.mappers';
import { AccommodationCardRow, AmenityRow } from './accommodation-search.repository';
import { AccommodationUnit } from './entities/accommodation-unit.entity';
import { Accommodation } from './entities/accommodation.entity';

export function toAccommodationCard(
  row: AccommodationCardRow,
  cover: Photo | null,
  amenities: AmenityRow[],
  stayNights: number | null,
): AccommodationCard {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    coverPhoto: cover,
    destination: { id: row.destination_id, slug: row.destination_slug, name: row.destination_name },
    region: { code: row.region_code, name: row.region_name },
    category: { id: row.category_id, slug: row.category_slug, name: row.category_name, icon: row.category_icon },
    ratingAvg: Number(row.rating_avg),
    ratingCount: Number(row.rating_count),
    fromPriceCents: row.from_price === null ? null : Math.round(Number(row.from_price)),
    stayNights,
    amenities: amenities.map(toAmenityView),
  };
}

export function toPartnerUnit(unit: AccommodationUnit): PartnerUnit {
  return {
    id: unit.id,
    accommodationId: unit.accommodationId,
    name: unit.name,
    description: unit.description,
    capacity: unit.capacity,
    bedSetup: unit.bedSetup,
    basePriceCents: unit.basePriceCents,
    quantity: unit.quantity,
    active: Boolean(unit.active),
  };
}

export function sortUnits(units: AccommodationUnit[] | undefined): AccommodationUnit[] {
  return [...(units ?? [])].sort(
    (first, second) => first.basePriceCents - second.basePriceCents || first.name.localeCompare(second.name, 'pt-BR'),
  );
}

export function toPartnerAccommodation(accommodation: Accommodation): PartnerAccommodation {
  return {
    id: accommodation.id,
    partnerId: accommodation.partnerId,
    slug: accommodation.slug,
    name: accommodation.name,
    summary: accommodation.summary,
    description: accommodation.description,
    address: accommodation.address,
    houseRules: accommodation.houseRules,
    checkInTime: accommodation.checkInTime,
    checkOutTime: accommodation.checkOutTime,
    cancellationPolicy: accommodation.cancellationPolicy as CancellationPolicy,
    status: accommodation.status as ListingStatus,
    rejectionReason: accommodation.rejectionReason,
    destination: {
      id: accommodation.destination.id,
      slug: accommodation.destination.slug,
      name: accommodation.destination.name,
    },
    region: { code: accommodation.destination.region.code, name: accommodation.destination.region.name },
    category: toCategoryRef(accommodation.category),
    photos: sortPhotos(accommodation.photos).map(toPhotoView),
    amenities: sortByName(accommodation.amenities).map(toAmenityView),
    units: sortUnits(accommodation.units).map(toPartnerUnit),
    minPriceCents: accommodation.minPriceCents,
    ratingAvg: Number(accommodation.ratingAvg),
    ratingCount: accommodation.ratingCount,
    bookingCount: accommodation.bookingCount,
    createdAt: toIso(accommodation.createdAt),
    updatedAt: toIso(accommodation.updatedAt),
  };
}

export function toPartnerAccommodationSummary(
  accommodation: Accommodation & { unitCount?: number },
  cover: Photo | null,
): PartnerAccommodationSummary {
  return {
    id: accommodation.id,
    slug: accommodation.slug,
    name: accommodation.name,
    status: accommodation.status as ListingStatus,
    rejectionReason: accommodation.rejectionReason,
    coverPhoto: cover,
    destination: {
      id: accommodation.destination.id,
      slug: accommodation.destination.slug,
      name: accommodation.destination.name,
    },
    category: toCategoryRef(accommodation.category),
    minPriceCents: accommodation.minPriceCents,
    unitCount: accommodation.unitCount ?? 0,
    ratingAvg: Number(accommodation.ratingAvg),
    ratingCount: accommodation.ratingCount,
    updatedAt: toIso(accommodation.updatedAt),
  };
}
