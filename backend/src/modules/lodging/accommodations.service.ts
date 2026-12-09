import { Injectable } from '@nestjs/common';
import {
  AccommodationDetail,
  AccommodationListQuery,
  AccommodationPage,
  AvailabilityCalendar,
  AvailabilityQuery,
  CancellationPolicy,
  StayQuery,
} from '@viajar/contracts';
import { notFound } from '../../common/errors/domain.exception';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { addDays } from '../catalog/calendar';
import { sortByName, sortPhotos, toAmenityView, toCategoryRef, toPhotoView } from '../catalog/catalog.mappers';
import { AccommodationSearchRepository } from './accommodation-search.repository';
import { AccommodationsRepository } from './accommodations.repository';
import { sortUnits, toAccommodationCard } from './lodging.mappers';
import { buildCalendar, quoteUnitStay } from './stay-pricing';

const CARD_AMENITIES = 4;

@Injectable()
export class AccommodationsService {
  constructor(
    private readonly searchRepository: AccommodationSearchRepository,
    private readonly accommodationsRepository: AccommodationsRepository,
  ) {}

  async list(query: AccommodationListQuery): Promise<AccommodationPage> {
    const result = await this.searchRepository.search(query);
    const ids = result.rows.map((row) => row.id);
    const [covers, amenities] = await Promise.all([
      this.searchRepository.coverPhotos(ids),
      this.searchRepository.topAmenities(ids, CARD_AMENITIES),
    ]);
    return {
      data: result.rows.map((row) => {
        const cover = covers.get(row.id);
        return toAccommodationCard(row, cover ? toPhotoView(cover) : null, amenities.get(row.id) ?? [], result.stayNights);
      }),
      meta: buildPaginationMeta(query.page, query.pageSize, result.total),
    };
  }

  async detail(slug: string, stay: StayQuery): Promise<AccommodationDetail> {
    const accommodation = await this.accommodationsRepository.findPublishedBySlug(slug);
    if (!accommodation) throw notFound('Hospedagem não encontrada.');
    const units = sortUnits(accommodation.units);
    const rows =
      stay.checkIn && stay.checkOut
        ? await this.accommodationsRepository.findAvailability(
            units.map((unit) => unit.id),
            stay.checkIn,
            addDays(stay.checkOut, -1),
          )
        : [];
    return {
      id: accommodation.id,
      slug: accommodation.slug,
      name: accommodation.name,
      summary: accommodation.summary,
      description: accommodation.description,
      address: accommodation.address,
      houseRules: accommodation.houseRules,
      checkInTime: accommodation.checkInTime,
      checkOutTime: accommodation.checkOutTime,
      cancellationPolicy: accommodation.cancellationPolicy as CancellationPolicy,
      destination: {
        id: accommodation.destination.id,
        slug: accommodation.destination.slug,
        name: accommodation.destination.name,
      },
      region: { code: accommodation.destination.region.code, name: accommodation.destination.region.name },
      category: toCategoryRef(accommodation.category),
      partner: { id: accommodation.partner.id, tradeName: accommodation.partner.tradeName },
      photos: sortPhotos(accommodation.photos).map(toPhotoView),
      amenities: sortByName(accommodation.amenities).map(toAmenityView),
      units: units.map((unit) => ({
        id: unit.id,
        name: unit.name,
        description: unit.description,
        capacity: unit.capacity,
        bedSetup: unit.bedSetup,
        basePriceCents: unit.basePriceCents,
        stay:
          stay.checkIn && stay.checkOut
            ? quoteUnitStay(
                unit,
                rows.filter((row) => row.unitId === unit.id),
                stay.checkIn,
                stay.checkOut,
                stay.guests,
              )
            : null,
      })),
      rating: { average: Number(accommodation.ratingAvg), count: accommodation.ratingCount },
      bookingCount: accommodation.bookingCount,
      fromPriceCents: accommodation.minPriceCents,
    };
  }

  async availability(slug: string, query: AvailabilityQuery): Promise<AvailabilityCalendar> {
    const accommodation = await this.accommodationsRepository.findPublishedIdBySlug(slug);
    if (!accommodation) throw notFound('Hospedagem não encontrada.');
    const unit = await this.accommodationsRepository.findActiveUnit(accommodation.id, query.unitId);
    if (!unit) throw notFound('Acomodação não encontrada.');
    const rows = await this.accommodationsRepository.findAvailability([unit.id], query.from, query.to);
    return { unitId: unit.id, from: query.from, to: query.to, days: buildCalendar(unit, rows, query.from, query.to) };
  }
}
