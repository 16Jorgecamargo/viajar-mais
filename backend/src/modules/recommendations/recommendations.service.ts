import { Injectable } from '@nestjs/common';
import { Recommendation, RecommendationList, RecommendationType } from '@viajar/contracts';
import { ListingCardsReader, ListingRow } from '../favorites/listing-cards.reader';
import { DestinationCandidateRow, HistoryEntry, RecommendationsRepository } from './recommendations.repository';
import { emptyProfile, isPersonalized, rankCandidates, ScoringCandidate, ScoringProfile } from './recommendation-scoring';

interface ListingCandidate extends ScoringCandidate {
  row: ListingRow;
}

interface DestinationCandidate extends ScoringCandidate {
  row: DestinationCandidateRow;
}

function compact(values: (string | null | undefined)[]): string[] {
  return values.filter((value): value is string => Boolean(value));
}

@Injectable()
export class RecommendationsService {
  constructor(
    private readonly recommendationsRepository: RecommendationsRepository,
    private readonly cards: ListingCardsReader,
  ) {}

  async recommend(userId: string | null, type: RecommendationType, limit: number): Promise<RecommendationList> {
    const { profile, history } = userId ? await this.buildProfile(userId) : { profile: emptyProfile(), history: [] };
    const data = type === 'destination'
      ? await this.recommendDestinations(profile, history, limit)
      : await this.recommendListings(type, profile, history, limit);
    return { type, personalized: isPersonalized(profile), data };
  }

  private async buildProfile(userId: string): Promise<{ profile: ScoringProfile; history: HistoryEntry[] }> {
    const [interests, history] = await Promise.all([
      this.recommendationsRepository.interests(userId),
      this.recommendationsRepository.history(userId),
    ]);
    const profile = emptyProfile();
    for (const interest of interests) {
      if (!profile.interests.has(interest.slug)) profile.interests.set(interest.slug, interest.name);
    }
    for (const entry of history) {
      for (const slug of compact([entry.categorySlug, entry.destinationCategorySlug])) profile.historyCategories.add(slug);
      profile.historyRegions.add(entry.regionCode);
    }
    return { profile, history };
  }

  private async recommendListings(
    type: 'accommodation' | 'experience',
    baseProfile: ScoringProfile,
    history: HistoryEntry[],
    limit: number,
  ): Promise<Recommendation[]> {
    const rows = await this.cards.find(type, { publishedOnly: true });
    const profile: ScoringProfile = { ...baseProfile, excludedIds: new Set(history.map((entry) => entry.listingId)) };
    const candidates: ListingCandidate[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      categorySlugs: compact([row.categorySlug, row.destinationCategorySlug]),
      regionCode: row.destination.regionCode,
      regionName: row.destination.regionName,
      bookingCount: row.bookingCount,
      ratingAvg: row.ratingAvg,
      ratingCount: row.ratingCount,
      row,
    }));
    return rankCandidates(candidates, profile, limit).map(({ candidate, score, reason }) => ({
      type,
      id: candidate.row.id,
      slug: candidate.row.slug,
      name: candidate.row.name,
      summary: candidate.row.summary,
      coverImage: candidate.row.coverImage ?? candidate.row.destinationCoverImage,
      coverAlt: candidate.row.coverImage ? candidate.row.coverAlt : (candidate.row.coverAlt ?? candidate.row.destination.name),
      region: { code: candidate.row.destination.regionCode, name: candidate.row.destination.regionName },
      destinationName: candidate.row.destination.name,
      destinationSlug: candidate.row.destination.slug,
      categoryName: candidate.row.categoryName,
      ratingAvg: candidate.row.ratingAvg,
      ratingCount: candidate.row.ratingCount,
      fromPriceCents: candidate.row.fromPriceCents,
      score,
      reason,
    }));
  }

  private async recommendDestinations(
    baseProfile: ScoringProfile,
    history: HistoryEntry[],
    limit: number,
  ): Promise<Recommendation[]> {
    const rows = await this.recommendationsRepository.destinations();
    const profile: ScoringProfile = { ...baseProfile, excludedIds: new Set(history.map((entry) => entry.destinationId)) };
    const candidates: DestinationCandidate[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      categorySlugs: compact([row.categorySlug]),
      regionCode: row.regionCode,
      regionName: row.regionName,
      bookingCount: row.bookingCount,
      ratingAvg: row.ratingAvg,
      ratingCount: row.ratingCount,
      row,
    }));
    return rankCandidates(candidates, profile, limit).map(({ candidate, score, reason }) => ({
      type: 'destination',
      id: candidate.row.id,
      slug: candidate.row.slug,
      name: candidate.row.name,
      summary: candidate.row.summary,
      coverImage: candidate.row.coverImage,
      coverAlt: candidate.row.name,
      region: { code: candidate.row.regionCode, name: candidate.row.regionName },
      destinationName: null,
      destinationSlug: null,
      categoryName: candidate.row.categoryName,
      ratingAvg: candidate.row.ratingAvg,
      ratingCount: candidate.row.ratingCount,
      fromPriceCents: candidate.row.fromPriceCents,
      score,
      reason,
    }));
  }
}
