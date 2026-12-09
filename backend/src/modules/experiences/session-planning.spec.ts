import { experienceListQuerySchema } from '@viajar/contracts';
import { buildExperienceSearch } from './experience-search';
import { planSessionStarts, seatsLeft, sessionEnd } from './session-planning';

describe('session planning', () => {
  const now = new Date('2027-01-01T12:00:00Z');

  it('creates one start per selected weekday and time, in São Paulo time', () => {
    const starts = planSessionStarts({ from: '2027-01-04', to: '2027-01-10', weekdays: [1, 3], times: ['14:00', '09:00'] }, now);
    expect(starts.map((date) => date.toISOString())).toEqual([
      '2027-01-04T12:00:00.000Z',
      '2027-01-04T17:00:00.000Z',
      '2027-01-06T12:00:00.000Z',
      '2027-01-06T17:00:00.000Z',
    ]);
  });

  it('skips instants that already passed and duplicated times', () => {
    const starts = planSessionStarts({ from: '2027-01-01', to: '2027-01-01', weekdays: [5], times: ['08:00', '10:00', '10:00'] }, now);
    expect(starts.map((date) => date.toISOString())).toEqual(['2027-01-01T13:00:00.000Z']);
  });

  it('computes the end from the duration and the seats left', () => {
    expect(sessionEnd(new Date('2027-01-04T12:00:00Z'), 90).toISOString()).toBe('2027-01-04T13:30:00.000Z');
    expect(seatsLeft({ capacity: 10, reservedSeats: 4, status: 'open' })).toBe(6);
    expect(seatsLeft({ capacity: 10, reservedSeats: 4, status: 'cancelled' })).toBe(0);
  });
});

describe('buildExperienceSearch', () => {
  const now = new Date('2027-01-01T12:00:00Z');

  it('uses the base price without date filters', () => {
    const plan = buildExperienceSearch(experienceListQuerySchema.parse({}), now);
    expect(plan.withSql).toBe('');
    expect(plan.priceExpression).toBe('e.price_per_person_cents');
    expect(plan.whereSql).toContain("e.status = 'published'");
  });

  it('requires an open future session on the São Paulo day with enough seats', () => {
    const plan = buildExperienceSearch(experienceListQuerySchema.parse({ date: '2027-01-05', participants: '3' }), now);
    expect(plan.params).toMatchObject({
      participants: 3,
      now: '2027-01-01 12:00:00.000',
      dayStart: '2027-01-05 03:00:00.000',
      dayEnd: '2027-01-06 03:00:00.000',
    });
    expect(plan.withSql).toContain("s.status = 'open'");
    expect(plan.withSql).toContain('(s.capacity - s.reserved_seats) >= @participants');
    expect(plan.priceExpression).toBe('sp.price');
  });
});
