import { accommodationListQuerySchema } from '@viajar/contracts';
import { buildAccommodationSearch, escapeLike } from './accommodation-search';

const parse = (input: Record<string, unknown>) => accommodationListQuerySchema.parse(input);

describe('buildAccommodationSearch', () => {
  it('always restricts to published, not deleted listings of approved partners and uses min_price_cents', () => {
    const plan = buildAccommodationSearch(parse({}));
    expect(plan.whereSql).toContain("a.status = 'published'");
    expect(plan.whereSql).toContain('a.deleted_at IS NULL');
    expect(plan.whereSql).toContain("p.status = 'approved'");
    expect(plan.whereSql).toContain('a.min_price_cents IS NOT NULL');
    expect(plan.priceExpression).toBe('a.min_price_cents');
    expect(plan.withSql).toBe('');
    expect(plan.stayNights).toBeNull();
    expect(plan.orderSql).toBe('ORDER BY a.rating_avg DESC, a.booking_count DESC, a.name ASC, a.id ASC');
  });

  it('prices the period and requires every night free when dates are given', () => {
    const plan = buildAccommodationSearch(parse({ checkIn: '2027-01-10', checkOut: '2027-01-13', guests: '3' }));
    expect(plan.stayNights).toBe(3);
    expect(plan.params).toMatchObject({ checkIn: '2027-01-10', checkOut: '2027-01-13', nights: 3, guests: 3 });
    expect(plan.withSql).toContain('av.closed = 0 AND av.reserved_units + 1 <= av.total_units');
    expect(plan.withSql).toContain('HAVING COUNT(*) = @nights');
    expect(plan.withSql).toContain('u.capacity >= @guests');
    expect(plan.priceExpression).toBe('up.price');
    expect(plan.fromSql).toContain('JOIN unit_price up');
  });

  it('filters by unit capacity without dates', () => {
    const plan = buildAccommodationSearch(parse({ guests: 4 }));
    expect(plan.withSql).toContain('capacity >= @guests');
    expect(plan.params.guests).toBe(4);
    expect(plan.whereSql).not.toContain('a.min_price_cents IS NOT NULL');
  });

  it('builds text, place, category, price, rating and amenity filters with named parameters', () => {
    const plan = buildAccommodationSearch(
      parse({
        q: 'Pousada 100%',
        destination: 'morretes',
        region: 'litoral',
        category: 'pousada',
        minPrice: '10000',
        maxPrice: '50000',
        minRating: '4',
        amenities: 'wi-fi,piscina,wi-fi',
      }),
    );
    expect(plan.params).toMatchObject({
      q: '%Pousada 100\\%%',
      destination: 'morretes',
      region: 'litoral',
      category: 'pousada',
      minPrice: 10000,
      maxPrice: 50000,
      minRating: 4,
      amenity0: 'wi-fi',
      amenity1: 'piscina',
      amenityCount: 2,
    });
    expect(plan.whereSql).toContain('d.slug = @destination');
    expect(plan.whereSql).toContain('d.region_code = @region');
    expect(plan.whereSql).toContain('c.slug = @category');
    expect(plan.whereSql).toContain('a.min_price_cents >= @minPrice');
    expect(plan.whereSql).toContain('a.min_price_cents <= @maxPrice');
    expect(plan.whereSql).toContain('am.slug IN (@amenity0, @amenity1)) = @amenityCount');
    expect(plan.orderSql).toContain('CASE WHEN a.name LIKE @qPrefix');
  });

  it('compares the nightly average with the price filter when dates are given', () => {
    const plan = buildAccommodationSearch(parse({ checkIn: '2027-01-10', checkOut: '2027-01-12', maxPrice: 20000 }));
    expect(plan.whereSql).toContain('(up.price * 1.0 / @nights) <= @maxPrice');
  });

  it.each([
    ['price_asc', 'ORDER BY a.min_price_cents ASC'],
    ['price_desc', 'ORDER BY a.min_price_cents DESC'],
    ['rating', 'ORDER BY a.rating_avg DESC, a.rating_count DESC'],
    ['popularity', 'ORDER BY a.booking_count DESC'],
  ])('orders by %s', (sort, expected) => {
    expect(buildAccommodationSearch(parse({ sort })).orderSql.startsWith(expected)).toBe(true);
  });

  it('rejects inconsistent query parameters', () => {
    expect(accommodationListQuerySchema.safeParse({ checkIn: '2027-01-10' }).success).toBe(false);
    expect(accommodationListQuerySchema.safeParse({ checkIn: '2027-01-10', checkOut: '2027-01-10' }).success).toBe(false);
    expect(accommodationListQuerySchema.safeParse({ checkIn: '2027-01-01', checkOut: '2027-03-01' }).success).toBe(false);
    expect(accommodationListQuerySchema.safeParse({ minPrice: 500, maxPrice: 100 }).success).toBe(false);
    expect(accommodationListQuerySchema.safeParse({ pageSize: 51 }).success).toBe(false);
  });

  it('escapes LIKE wildcards', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
  });
});
