import { accountProgress, pointsForPaid, tierFor } from './loyalty-rules';

describe('loyalty rules (RN14)', () => {
  it('grants one point per R$ 10 paid, rounding down', () => {
    expect(pointsForPaid(0)).toBe(0);
    expect(pointsForPaid(999)).toBe(0);
    expect(pointsForPaid(1000)).toBe(1);
    expect(pointsForPaid(75050)).toBe(75);
  });

  it('multiplies points by the tier perk', () => {
    expect(pointsForPaid(100000, 'semente')).toBe(100);
    expect(pointsForPaid(100000, 'pinhao')).toBe(125);
    expect(pointsForPaid(100000, 'araucaria')).toBe(150);
  });

  it.each([
    [0, 'semente'],
    [499, 'semente'],
    [500, 'pinhao'],
    [1499, 'pinhao'],
    [1500, 'araucaria'],
    [9000, 'araucaria'],
  ] as const)('%i lifetime points is tier %s', (points, tier) => {
    expect(tierFor(points)).toBe(tier);
  });

  it('reports progress toward the next tier', () => {
    expect(accountProgress(120, 250)).toEqual({
      balance: 120,
      lifetimePoints: 250,
      tier: 'semente',
      nextTier: 'pinhao',
      pointsToNextTier: 250,
      progressPercent: 50,
      pointsExpireAt: null,
    });
    expect(accountProgress(800, 1000)).toMatchObject({ tier: 'pinhao', nextTier: 'araucaria', pointsToNextTier: 500, progressPercent: 50 });
    expect(accountProgress(10, 2000)).toMatchObject({ tier: 'araucaria', nextTier: null, pointsToNextTier: null, progressPercent: 100 });
  });
});
