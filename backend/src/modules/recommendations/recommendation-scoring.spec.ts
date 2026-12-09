import { emptyProfile, isPersonalized, rankCandidates, scoreCandidate, ScoringCandidate, ScoringProfile } from './recommendation-scoring';

function candidate(overrides: Partial<ScoringCandidate>): ScoringCandidate {
  return {
    id: overrides.id ?? 'id',
    name: overrides.name ?? 'Lugar',
    categorySlugs: overrides.categorySlugs ?? [],
    regionCode: overrides.regionCode ?? 'litoral',
    regionName: overrides.regionName ?? 'Litoral',
    bookingCount: overrides.bookingCount ?? 0,
    ratingAvg: overrides.ratingAvg ?? 0,
    ratingCount: overrides.ratingCount ?? 0,
  };
}

function profile(overrides: Partial<ScoringProfile>): ScoringProfile {
  return { ...emptyProfile(), ...overrides };
}

describe('recommendation scoring', () => {
  const tourist = profile({
    interests: new Map([['trilhas', 'Trilhas']]),
    historyCategories: new Set(['chale']),
    historyRegions: new Set(['campos-gerais']),
  });

  it('adds 3 for an interest, 2 for a past category and 1 for a visited region', () => {
    const scored = scoreCandidate(
      candidate({ categorySlugs: ['trilhas', 'chale'], regionCode: 'campos-gerais', regionName: 'Campos Gerais' }),
      tourist,
    );
    expect(scored.score).toBe(6);
    expect(scored.reason).toBe('Porque você curte trilhas');
  });

  it('explains history and region matches in Portuguese', () => {
    expect(scoreCandidate(candidate({ categorySlugs: ['chale'] }), tourist)).toMatchObject({
      score: 2,
      reason: 'Parecido com o que você já salvou ou reservou',
    });
    expect(scoreCandidate(candidate({ regionCode: 'campos-gerais', regionName: 'Campos Gerais' }), tourist)).toMatchObject({
      score: 1,
      reason: 'Na região Campos Gerais, que você já conhece',
    });
  });

  it('falls back to popularity and rating reasons for anonymous visitors', () => {
    const anonymous = emptyProfile();
    expect(isPersonalized(anonymous)).toBe(false);
    expect(scoreCandidate(candidate({ bookingCount: 12, regionName: 'Campos Gerais' }), anonymous)).toMatchObject({
      score: 0,
      reason: 'Popular na região Campos Gerais',
    });
    expect(scoreCandidate(candidate({ ratingAvg: 4.8, ratingCount: 5 }), anonymous).reason).toBe(
      'Muito bem avaliado pelos viajantes',
    );
  });

  it('ranks by score, then bookings, then rating, and puts already seen items last', () => {
    const items = [
      candidate({ id: 'popular', name: 'Popular', bookingCount: 50, ratingAvg: 3 }),
      candidate({ id: 'top-rated', name: 'Bem avaliado', bookingCount: 50, ratingAvg: 4.9 }),
      candidate({ id: 'match', name: 'Trilha', categorySlugs: ['trilhas'] }),
      candidate({ id: 'seen', name: 'Já reservado', categorySlugs: ['trilhas', 'chale'] }),
    ];
    const ranked = rankCandidates(items, { ...tourist, excludedIds: new Set(['seen']) }, 10);
    expect(ranked.map((entry) => entry.candidate.id)).toEqual(['match', 'top-rated', 'popular', 'seen']);
    expect(rankCandidates(items, { ...tourist, excludedIds: new Set(['seen']) }, 2).map((entry) => entry.candidate.id)).toEqual([
      'match',
      'top-rated',
    ]);
  });
});
