import { buildAvailabilityRows, buildCalendar, quoteUnitStay } from './stay-pricing';

describe('stay pricing', () => {
  const unit = { capacity: 2, basePriceCents: 30000 };

  describe('buildAvailabilityRows', () => {
    it('creates one open row per day with the unit quantity as total', () => {
      const rows = buildAvailabilityRows('unit-1', 4, '2026-12-30', 365);
      expect(rows).toHaveLength(365);
      expect(rows[0]).toEqual({
        unitId: 'unit-1',
        date: '2026-12-30',
        totalUnits: 4,
        reservedUnits: 0,
        priceCents: null,
        closed: false,
      });
      expect(rows[2].date).toBe('2027-01-01');
      expect(rows[364].date).toBe('2027-12-29');
      expect(new Set(rows.map((row) => row.date)).size).toBe(365);
    });

    it('crosses February in leap years correctly', () => {
      const rows = buildAvailabilityRows('unit-1', 1, '2028-02-28', 3);
      expect(rows.map((row) => row.date)).toEqual(['2028-02-28', '2028-02-29', '2028-03-01']);
    });
  });

  describe('quoteUnitStay', () => {
    const rows = [
      { date: '2027-01-10', totalUnits: 3, reservedUnits: 0, priceCents: null, closed: false },
      { date: '2027-01-11', totalUnits: 3, reservedUnits: 2, priceCents: 45000, closed: false },
      { date: '2027-01-12', totalUnits: 3, reservedUnits: 3, priceCents: null, closed: false },
    ];

    it('sums the custom price of the day or the base price for each night, excluding the checkout day', () => {
      const quote = quoteUnitStay(unit, rows, '2027-01-10', '2027-01-12', 2);
      expect(quote).toEqual({ available: true, nights: 2, availableUnits: 1, totalCents: 75000, fitsGuests: true });
    });

    it('is unavailable when any night is sold out', () => {
      const quote = quoteUnitStay(unit, rows, '2027-01-11', '2027-01-13');
      expect(quote.available).toBe(false);
      expect(quote.availableUnits).toBe(0);
      expect(quote.totalCents).toBe(45000 + 30000);
    });

    it('is unavailable when a night is closed', () => {
      const closed = rows.map((row) => (row.date === '2027-01-10' ? { ...row, closed: true } : row));
      expect(quoteUnitStay(unit, closed, '2027-01-10', '2027-01-11').available).toBe(false);
    });

    it('is unavailable without calendar rows and returns no price', () => {
      const quote = quoteUnitStay(unit, rows, '2027-03-01', '2027-03-03');
      expect(quote).toMatchObject({ available: false, totalCents: null, availableUnits: 0, nights: 2 });
    });

    it('rejects more guests than the capacity', () => {
      const quote = quoteUnitStay(unit, rows, '2027-01-10', '2027-01-11', 3);
      expect(quote).toMatchObject({ available: false, fitsGuests: false, totalCents: 30000 });
    });

    it('multiplies by the requested quantity and checks free units', () => {
      expect(quoteUnitStay(unit, rows, '2027-01-10', '2027-01-11', 2, 3)).toMatchObject({ available: true, totalCents: 90000 });
      expect(quoteUnitStay(unit, rows, '2027-01-10', '2027-01-12', 2, 2).available).toBe(false);
    });
  });

  describe('buildCalendar', () => {
    it('returns every day in the inclusive range with effective price and free units', () => {
      const calendar = buildCalendar(
        unit,
        [{ date: '2027-01-10', totalUnits: 3, reservedUnits: 1, priceCents: 50000, closed: false }],
        '2027-01-10',
        '2027-01-11',
      );
      expect(calendar).toEqual([
        { date: '2027-01-10', availableUnits: 2, totalUnits: 3, reservedUnits: 1, priceCents: 50000, customPrice: true, closed: false },
        { date: '2027-01-11', availableUnits: 0, totalUnits: 0, reservedUnits: 0, priceCents: 30000, customPrice: false, closed: true },
      ]);
    });
  });
});
