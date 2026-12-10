import {
  addDays,
  buildExperienceLine,
  buildLodgingLines,
  CouponRules,
  couponError,
  discountFor,
  enumerateNights,
  instantAt,
  nightsBetween,
  refundDecision,
  sumLines,
} from './reservation-rules';

describe('reservation pricing (RN05 / RN06)', () => {
  it('multiplies the nightly price by the number of nights and units', () => {
    const nights = enumerateNights('2027-01-10', '2027-01-13').map((date) => ({ date, priceCents: 25000 }));
    const lines = buildLodgingLines('Duplo', nights, 2);
    expect(lines).toEqual([
      { label: 'Duplo · 3 noites · 2 unidades', nights: 3, quantity: 2, unitPriceCents: 25000, lineTotalCents: 150000 },
    ]);
    expect(sumLines(lines)).toBe(150000);
  });

  it('groups nights with different daily prices into separate lines', () => {
    const lines = buildLodgingLines(
      'Suíte',
      [
        { date: '2027-01-10', priceCents: 30000 },
        { date: '2027-01-11', priceCents: 42000 },
        { date: '2027-01-12', priceCents: 30000 },
      ],
      1,
    );
    expect(lines).toEqual([
      { label: 'Suíte · 2 noites', nights: 2, quantity: 1, unitPriceCents: 30000, lineTotalCents: 60000 },
      { label: 'Suíte · 1 noite', nights: 1, quantity: 1, unitPriceCents: 42000, lineTotalCents: 42000 },
    ]);
    expect(sumLines(lines)).toBe(102000);
  });

  it('charges experiences per participant', () => {
    expect(buildExperienceLine('Trilha', 8900, 3)).toEqual({
      label: 'Trilha',
      nights: null,
      quantity: 3,
      unitPriceCents: 8900,
      lineTotalCents: 26700,
    });
  });

  it('counts nights across month boundaries', () => {
    expect(nightsBetween('2027-01-30', '2027-02-02')).toBe(3);
    expect(enumerateNights('2027-01-30', '2027-02-02')).toEqual(['2027-01-30', '2027-01-31', '2027-02-01']);
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });

  it('builds instants in the Paraná time zone', () => {
    expect(instantAt('2027-01-10', '14:00').toISOString()).toBe('2027-01-10T17:00:00.000Z');
  });
});

describe('cancellation policy (RN10)', () => {
  const start = new Date('2027-03-20T17:00:00.000Z');
  const hoursBefore = (hours: number) => new Date(start.getTime() - hours * 3_600_000);

  it.each([
    ['flexible', 48, 100, 50000],
    ['flexible', 24, 100, 50000],
    ['flexible', 23, 0, 0],
    ['moderate', 5 * 24 + 1, 100, 50000],
    ['moderate', 5 * 24, 100, 50000],
    ['moderate', 5 * 24 - 1, 50, 25000],
    ['moderate', 2, 50, 25000],
    ['strict', 8 * 24, 50, 25000],
    ['strict', 7 * 24, 50, 25000],
    ['strict', 7 * 24 - 1, 0, 0],
  ] as const)('%s policy %i hours before start refunds %i%%', (policy, hours, percent, refund) => {
    const decision = refundDecision(policy, 50000, start, hoursBefore(hours));
    expect(decision.percent).toBe(percent);
    expect(decision.refundCents).toBe(refund);
  });

  it('never refunds when nothing was paid', () => {
    expect(refundDecision('flexible', 0, start, hoursBefore(100))).toMatchObject({ percent: 0, refundCents: 0 });
  });

  it('rounds partial refunds down to whole cents', () => {
    expect(refundDecision('moderate', 33333, start, hoursBefore(1)).refundCents).toBe(16666);
  });
});

describe('coupon validation', () => {
  const now = new Date('2027-01-10T12:00:00.000Z');
  const base: CouponRules = {
    active: true,
    discountType: 'percent',
    discountValue: 10,
    minTotalCents: 0,
    maxUsesPerUser: null,
    validFrom: null,
    validUntil: null,
    maxUses: null,
    usedCount: 0,
    userId: null,
  };

  it('accepts a valid public coupon', () => {
    expect(couponError(base, 'user-1', 10000, now)).toBeNull();
  });

  it.each([
    ['missing coupon', null, 'Cupom inválido ou inativo.'],
    ['inactive coupon', { ...base, active: false }, 'Cupom inválido ou inativo.'],
    ['coupon of another user', { ...base, userId: 'user-2' }, 'Este cupom não está disponível para a sua conta.'],
    ['coupon not started', { ...base, validFrom: new Date('2027-02-01T00:00:00Z') }, 'Este cupom ainda não está valendo.'],
    ['expired coupon', { ...base, validUntil: new Date('2027-01-01T00:00:00Z') }, 'Este cupom expirou.'],
    ['exhausted coupon', { ...base, maxUses: 5, usedCount: 5 }, 'Este cupom já atingiu o limite de usos.'],
  ])('rejects %s', (_name, coupon, message) => {
    expect(couponError(coupon, 'user-1', 10000, now)).toBe(message);
  });

  it('enforces the minimum total', () => {
    expect(couponError({ ...base, minTotalCents: 50000 }, 'user-1', 49999, now)).toBe(
      'Este cupom vale para compras a partir de R$ 500,00.',
    );
  });

  it('accepts a personal coupon for its owner', () => {
    expect(couponError({ ...base, userId: 'user-1', maxUses: 1 }, 'user-1', 10000, now)).toBeNull();
  });

  it('computes percent and fixed discounts without exceeding the subtotal', () => {
    expect(discountFor('percent', 15, 33333)).toBe(4999);
    expect(discountFor('fixed', 5000, 33333)).toBe(5000);
    expect(discountFor('fixed', 50000, 33333)).toBe(33333);
  });
});
