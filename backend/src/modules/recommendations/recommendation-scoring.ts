export const INTEREST_POINTS = 3;
export const HISTORY_CATEGORY_POINTS = 2;
export const HISTORY_REGION_POINTS = 1;

export interface ScoringProfile {
  interests: Map<string, string>;
  historyCategories: Set<string>;
  historyRegions: Set<string>;
  excludedIds: Set<string>;
}

export interface ScoringCandidate {
  id: string;
  name: string;
  categorySlugs: string[];
  regionCode: string;
  regionName: string;
  bookingCount: number;
  ratingAvg: number;
  ratingCount: number;
}

export interface ScoredCandidate<T extends ScoringCandidate> {
  candidate: T;
  score: number;
  reason: string;
  excluded: boolean;
}

export function emptyProfile(): ScoringProfile {
  return { interests: new Map(), historyCategories: new Set(), historyRegions: new Set(), excludedIds: new Set() };
}

export function isPersonalized(profile: ScoringProfile): boolean {
  return profile.interests.size > 0 || profile.historyCategories.size > 0 || profile.historyRegions.size > 0;
}

function lowerFirst(text: string): string {
  return text.length > 0 ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

export function scoreCandidate<T extends ScoringCandidate>(candidate: T, profile: ScoringProfile): ScoredCandidate<T> {
  const matchedInterest = candidate.categorySlugs.find((slug) => profile.interests.has(slug));
  const matchesHistory = candidate.categorySlugs.some((slug) => profile.historyCategories.has(slug));
  const matchesRegion = profile.historyRegions.has(candidate.regionCode);
  let score = 0;
  if (matchedInterest) score += INTEREST_POINTS;
  if (matchesHistory) score += HISTORY_CATEGORY_POINTS;
  if (matchesRegion) score += HISTORY_REGION_POINTS;

  let reason: string;
  if (matchedInterest) {
    reason = `Porque você curte ${lowerFirst(profile.interests.get(matchedInterest) as string)}`;
  } else if (matchesHistory) {
    reason = 'Parecido com o que você já salvou ou reservou';
  } else if (matchesRegion) {
    reason = `Na região ${candidate.regionName}, que você já conhece`;
  } else if (candidate.bookingCount > 0) {
    reason = `Popular na região ${candidate.regionName}`;
  } else if (candidate.ratingCount > 0 && candidate.ratingAvg >= 4.5) {
    reason = 'Muito bem avaliado pelos viajantes';
  } else {
    reason = `Para conhecer na região ${candidate.regionName}`;
  }
  return { candidate, score, reason, excluded: profile.excludedIds.has(candidate.id) };
}

export function compareScored<T extends ScoringCandidate>(first: ScoredCandidate<T>, second: ScoredCandidate<T>): number {
  if (first.score !== second.score) return second.score - first.score;
  if (first.candidate.bookingCount !== second.candidate.bookingCount) {
    return second.candidate.bookingCount - first.candidate.bookingCount;
  }
  if (first.candidate.ratingAvg !== second.candidate.ratingAvg) return second.candidate.ratingAvg - first.candidate.ratingAvg;
  if (first.candidate.ratingCount !== second.candidate.ratingCount) {
    return second.candidate.ratingCount - first.candidate.ratingCount;
  }
  return first.candidate.name.localeCompare(second.candidate.name, 'pt-BR');
}

export function rankCandidates<T extends ScoringCandidate>(
  candidates: T[],
  profile: ScoringProfile,
  limit: number,
): ScoredCandidate<T>[] {
  const scored = candidates.map((candidate) => scoreCandidate(candidate, profile)).sort(compareScored);
  const fresh = scored.filter((entry) => !entry.excluded);
  const seen = scored.filter((entry) => entry.excluded);
  return [...fresh, ...seen].slice(0, Math.max(0, limit));
}
