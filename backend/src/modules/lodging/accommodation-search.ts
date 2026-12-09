import { AccommodationListQuery } from '@viajar/contracts';
import { daysBetween } from '../catalog/calendar';

export type SqlParams = Record<string, string | number | null>;

export interface SearchPlan {
  withSql: string;
  fromSql: string;
  whereSql: string;
  orderSql: string;
  priceExpression: string;
  stayNights: number | null;
  params: SqlParams;
}

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

export function buildAccommodationSearch(query: AccommodationListQuery): SearchPlan {
  const params: SqlParams = {};
  const where = ["a.status = 'published'", 'a.deleted_at IS NULL', "p.status = 'approved'"];
  let withSql = '';
  let priceJoin = '';
  let priceExpression = 'a.min_price_cents';
  let nightlyExpression = 'a.min_price_cents';
  let stayNights: number | null = null;

  if (query.checkIn && query.checkOut) {
    stayNights = daysBetween(query.checkIn, query.checkOut);
    params.checkIn = query.checkIn;
    params.checkOut = query.checkOut;
    params.nights = stayNights;
    params.guests = query.guests ?? 1;
    withSql = [
      'WITH unit_price AS (',
      'SELECT priced.accommodation_id AS accommodation_id, MIN(priced.unit_total) AS price FROM (',
      'SELECT u.accommodation_id AS accommodation_id, SUM(COALESCE(av.price_cents, u.base_price_cents)) AS unit_total',
      'FROM accommodation_unit u JOIN availability av ON av.unit_id = u.id',
      'WHERE u.active = 1 AND u.capacity >= @guests AND av.date >= @checkIn AND av.date < @checkOut',
      'AND av.closed = 0 AND av.reserved_units + 1 <= av.total_units',
      'GROUP BY u.id HAVING COUNT(*) = @nights',
      ') priced GROUP BY priced.accommodation_id)',
    ].join(' ');
    priceJoin = 'JOIN unit_price up ON up.accommodation_id = a.id';
    priceExpression = 'up.price';
    nightlyExpression = '(up.price * 1.0 / @nights)';
  } else if (query.guests) {
    params.guests = query.guests;
    withSql = [
      'WITH unit_price AS (',
      'SELECT accommodation_id, MIN(base_price_cents) AS price FROM accommodation_unit',
      'WHERE active = 1 AND capacity >= @guests GROUP BY accommodation_id)',
    ].join(' ');
    priceJoin = 'JOIN unit_price up ON up.accommodation_id = a.id';
    priceExpression = 'up.price';
    nightlyExpression = 'up.price';
  } else {
    where.push('a.min_price_cents IS NOT NULL');
  }

  if (query.destination) {
    where.push('d.slug = @destination');
    params.destination = query.destination;
  }
  if (query.region) {
    where.push('d.region_code = @region');
    params.region = query.region;
  }
  if (query.q) {
    where.push("(a.name LIKE @q ESCAPE '\\' OR d.name LIKE @q ESCAPE '\\' OR d.municipality LIKE @q ESCAPE '\\')");
    params.q = `%${escapeLike(query.q)}%`;
    params.qPrefix = `${escapeLike(query.q)}%`;
  }
  if (query.category) {
    where.push('c.slug = @category');
    params.category = query.category;
  }
  if (query.minPrice !== undefined) {
    where.push(`${nightlyExpression} >= @minPrice`);
    params.minPrice = query.minPrice;
  }
  if (query.maxPrice !== undefined) {
    where.push(`${nightlyExpression} <= @maxPrice`);
    params.maxPrice = query.maxPrice;
  }
  if (query.minRating !== undefined) {
    where.push('a.rating_avg >= @minRating');
    params.minRating = query.minRating;
  }
  const amenities = [...new Set(query.amenities ?? [])];
  if (amenities.length > 0) {
    const placeholders = amenities.map((slug, index) => {
      params[`amenity${index}`] = slug;
      return `@amenity${index}`;
    });
    params.amenityCount = amenities.length;
    where.push(
      `(SELECT COUNT(DISTINCT am.slug) FROM accommodation_amenity aa JOIN amenity am ON am.id = aa.amenity_id WHERE aa.accommodation_id = a.id AND am.slug IN (${placeholders.join(', ')})) = @amenityCount`,
    );
  }

  const fromSql = [
    'FROM accommodation a',
    'JOIN destination d ON d.id = a.destination_id',
    'JOIN region r ON r.code = d.region_code',
    'JOIN category c ON c.id = a.category_id',
    'JOIN partner_profile p ON p.id = a.partner_id',
    priceJoin,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    withSql,
    fromSql,
    whereSql: `WHERE ${where.join(' AND ')}`,
    orderSql: `ORDER BY ${accommodationOrder(query, priceExpression)}`,
    priceExpression,
    stayNights,
    params,
  };
}

function accommodationOrder(query: AccommodationListQuery, priceExpression: string): string {
  switch (query.sort) {
    case 'price_asc':
      return `${priceExpression} ASC, a.rating_avg DESC, a.id ASC`;
    case 'price_desc':
      return `${priceExpression} DESC, a.rating_avg DESC, a.id ASC`;
    case 'rating':
      return 'a.rating_avg DESC, a.rating_count DESC, a.id ASC';
    case 'popularity':
      return 'a.booking_count DESC, a.rating_count DESC, a.id ASC';
    default: {
      const nameMatch = query.q
        ? "CASE WHEN a.name LIKE @qPrefix ESCAPE '\\' THEN 0 WHEN a.name LIKE @q ESCAPE '\\' THEN 1 ELSE 2 END ASC, "
        : '';
      return `${nameMatch}a.rating_avg DESC, a.booking_count DESC, a.name ASC, a.id ASC`;
    }
  }
}
