import { Injectable } from '@nestjs/common';
import {
  AccommodationPage,
  AdminListing,
  AdminListingQuery,
  ExperiencePage,
  ListingStatus,
  Paginated,
  SearchQuery,
  SearchResult,
} from '@viajar/contracts';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { toIso } from '../catalog/calendar';
import { ExperiencesService } from '../experiences/experiences.service';
import { AccommodationsService } from '../lodging/accommodations.service';
import { ListingsRepository } from './listings.repository';

@Injectable()
export class SearchService {
  constructor(
    private readonly accommodationsService: AccommodationsService,
    private readonly experiencesService: ExperiencesService,
    private readonly listingsRepository: ListingsRepository,
  ) {}

  async search(query: SearchQuery): Promise<SearchResult> {
    const shared = {
      destination: query.destination,
      region: query.region,
      q: query.q,
      category: query.category,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      minRating: query.minRating,
      sort: query.sort,
      page: query.page,
      pageSize: query.pageSize,
    };
    const [accommodations, experiences]: [AccommodationPage | null, ExperiencePage | null] = await Promise.all([
      query.type === 'experience'
        ? Promise.resolve(null)
        : this.accommodationsService.list({
            ...shared,
            guests: query.guests,
            amenities: query.amenities,
            checkIn: query.checkIn,
            checkOut: query.checkOut,
          }),
      query.type === 'accommodation'
        ? Promise.resolve(null)
        : this.experiencesService.list({
            ...shared,
            date: query.date ?? query.checkIn,
            participants: query.participants ?? query.guests,
          }),
    ]);
    return {
      type: query.type,
      accommodations,
      experiences,
      totals: {
        accommodations: accommodations?.meta.total ?? 0,
        experiences: experiences?.meta.total ?? 0,
      },
    };
  }

  async adminListings(query: AdminListingQuery): Promise<Paginated<AdminListing>> {
    const result = await this.listingsRepository.list(query);
    return {
      data: result.rows.map((row) => ({
        id: row.id,
        type: row.type,
        slug: row.slug,
        name: row.name,
        status: row.status as ListingStatus,
        rejectionReason: row.rejection_reason,
        partner: { id: row.partner_id, tradeName: row.partner_trade_name },
        destination: { id: row.destination_id, name: row.destination_name, slug: row.destination_slug },
        updatedAt: toIso(row.updated_at),
      })),
      meta: buildPaginationMeta(query.page, query.pageSize, result.total),
    };
  }
}
