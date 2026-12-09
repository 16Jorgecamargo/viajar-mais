import { Injectable } from '@nestjs/common';
import { LandingResponse, Promotion as PromotionView, Season, seasons } from '@viajar/contracts';
import { dbDateTimeToIso } from '../admin/reporting/dates';
import { firstName } from '../admin/reporting/metrics';
import { ListingCardsReader, toServiceCard } from '../favorites/listing-cards.reader';
import { ArticlesService } from './articles.service';
import { LandingCache } from './landing.cache';
import { DestinationCategoryRow, LandingRepository, TestimonialRow } from './landing.repository';
import { PromotionsService } from './promotions.service';

const LISTING_LIMIT = 8;
const TESTIMONIAL_LIMIT = 6;
const ARTICLE_LIMIT = 3;

const seasonLabels: Record<Season, string> = {
  summer: 'Verão',
  autumn: 'Outono',
  winter: 'Inverno',
  spring: 'Primavera',
};

function toTestimonial(row: TestimonialRow): LandingResponse['testimonials'][number] {
  const isAccommodation = Boolean(row.accommodationName);
  return {
    id: row.id,
    rating: Number(row.rating),
    title: row.title,
    comment: row.comment,
    authorFirstName: firstName(row.authorName),
    authorCity: row.authorCity,
    listingName: (isAccommodation ? row.accommodationName : row.experienceName) ?? '',
    listingSlug: (isAccommodation ? row.accommodationSlug : row.experienceSlug) ?? '',
    target: isAccommodation ? 'accommodation' : 'experience',
    createdAt: dbDateTimeToIso(row.createdAt) ?? row.createdAt,
    coverImage: row.coverImage ?? null,
  };
}

function destinationTags(rows: DestinationCategoryRow[]): Pick<LandingResponse['featuredDestinations'][number], 'categories' | 'tags'> {
  const categories = rows.map((row) => ({ id: row.id, scope: row.scope, slug: row.slug, name: row.name }));
  return {
    categories,
    tags: [...new Set(categories.map((category) => `${category.scope}:${category.slug}`))],
  };
}

function groupBySeason(promotions: PromotionView[]): LandingResponse['seasons'] {
  return seasons.map((season) => ({
    season,
    label: seasonLabels[season],
    promotions: promotions.filter((promotion) => promotion.season === season),
  }));
}

@Injectable()
export class LandingService {
  constructor(
    private readonly landingRepository: LandingRepository,
    private readonly cards: ListingCardsReader,
    private readonly promotionsService: PromotionsService,
    private readonly articlesService: ArticlesService,
    private readonly cache: LandingCache,
  ) {}

  landing(): Promise<LandingResponse> {
    return this.cache.get(() => this.build());
  }

  private async build(): Promise<LandingResponse> {
    const now = new Date();
    const [active, seasonal, regions, featured, stays, experiences, testimonials, articles, stats] = await Promise.all([
      this.promotionsService.active(now),
      this.promotionsService.upcomingOrActive(now),
      this.landingRepository.regions(),
      this.landingRepository.featuredDestinations(),
      this.cards.find('accommodation', { publishedOnly: true, orderByPopularity: true, limit: LISTING_LIMIT }),
      this.cards.find('experience', { publishedOnly: true, orderByPopularity: true, limit: LISTING_LIMIT }),
      this.landingRepository.testimonials(TESTIMONIAL_LIMIT),
      this.articlesService.latest(ARTICLE_LIMIT),
      this.landingRepository.stats(),
    ]);
    const categoriesByDestination = new Map<string, DestinationCategoryRow[]>();
    for (const row of await this.landingRepository.destinationCategories(featured.map((item) => item.id))) {
      const list = categoriesByDestination.get(row.destinationId) ?? [];
      list.push(row);
      categoriesByDestination.set(row.destinationId, list);
    }
    return {
      generatedAt: now.toISOString(),
      activePromotion: active[0] ?? null,
      regions,
      featuredDestinations: featured.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        summary: row.summary,
        coverImage: row.coverImage,
        bestSeason: row.bestSeason,
        mapX: row.mapX,
        mapY: row.mapY,
        region: { code: row.regionCode, name: row.regionName, color: row.regionColor },
        accommodationCount: row.accommodationCount,
        experienceCount: row.experienceCount,
        ...destinationTags(categoriesByDestination.get(row.id) ?? []),
      })),
      recommendedStays: stays.map(toServiceCard),
      experiences: experiences.map(toServiceCard),
      seasons: groupBySeason(seasonal),
      testimonials: testimonials.map(toTestimonial),
      articles,
      stats,
    };
  }
}
