import { ExperienceListQuery } from '@viajar/contracts';
import { saoPauloDayBounds, toSqlDateTime } from '../catalog/calendar';
import { escapeLike, SqlParams } from '../lodging/accommodation-search';

export interface ExperienceSearchPlan {
  withSql: string;
  fromSql: string;
  whereSql: string;
  orderSql: string;
  priceExpression: string;
  params: SqlParams;
}

export function buildExperienceSearch(query: ExperienceListQuery, now: Date = new Date()): ExperienceSearchPlan {
  const params: SqlParams = {};
  const where = ["e.status = 'published'", 'e.deleted_at IS NULL', "p.status = 'approved'"];
  let withSql = '';
  let priceJoin = '';
  let priceExpression = 'e.price_per_person_cents';

  if (query.date || query.participants) {
    const sessionFilters = [
      "s.status = 'open'",
      's.starts_at > @now',
      '(s.capacity - s.reserved_seats) >= @participants',
    ];
    params.now = toSqlDateTime(now);
    params.participants = query.participants ?? 1;
    if (query.date) {
      const bounds = saoPauloDayBounds(query.date);
      sessionFilters.push('s.starts_at >= @dayStart', 's.starts_at < @dayEnd');
      params.dayStart = toSqlDateTime(bounds.start);
      params.dayEnd = toSqlDateTime(bounds.end);
    }
    withSql = [
      'WITH session_price AS (',
      'SELECT s.experience_id AS experience_id, MIN(COALESCE(s.price_cents, ex.price_per_person_cents)) AS price',
      'FROM experience_session s JOIN experience ex ON ex.id = s.experience_id',
      `WHERE ${sessionFilters.join(' AND ')}`,
      'GROUP BY s.experience_id)',
    ].join(' ');
    priceJoin = 'JOIN session_price sp ON sp.experience_id = e.id';
    priceExpression = 'sp.price';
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
    where.push("(e.name LIKE @q ESCAPE '\\' OR d.name LIKE @q ESCAPE '\\' OR d.municipality LIKE @q ESCAPE '\\')");
    params.q = `%${escapeLike(query.q)}%`;
    params.qPrefix = `${escapeLike(query.q)}%`;
  }
  if (query.category) {
    where.push('c.slug = @category');
    params.category = query.category;
  }
  if (query.minPrice !== undefined) {
    where.push(`${priceExpression} >= @minPrice`);
    params.minPrice = query.minPrice;
  }
  if (query.maxPrice !== undefined) {
    where.push(`${priceExpression} <= @maxPrice`);
    params.maxPrice = query.maxPrice;
  }
  if (query.minRating !== undefined) {
    where.push('e.rating_avg >= @minRating');
    params.minRating = query.minRating;
  }

  const fromSql = [
    'FROM experience e',
    'JOIN destination d ON d.id = e.destination_id',
    'JOIN region r ON r.code = d.region_code',
    'JOIN category c ON c.id = e.category_id',
    'JOIN partner_profile p ON p.id = e.partner_id',
    priceJoin,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    withSql,
    fromSql,
    whereSql: `WHERE ${where.join(' AND ')}`,
    orderSql: `ORDER BY ${experienceOrder(query, priceExpression)}`,
    priceExpression,
    params,
  };
}

function experienceOrder(query: ExperienceListQuery, priceExpression: string): string {
  switch (query.sort) {
    case 'price_asc':
      return `${priceExpression} ASC, e.rating_avg DESC, e.id ASC`;
    case 'price_desc':
      return `${priceExpression} DESC, e.rating_avg DESC, e.id ASC`;
    case 'rating':
      return 'e.rating_avg DESC, e.rating_count DESC, e.id ASC';
    case 'popularity':
      return 'e.booking_count DESC, e.rating_count DESC, e.id ASC';
    default: {
      const nameMatch = query.q
        ? "CASE WHEN e.name LIKE @qPrefix ESCAPE '\\' THEN 0 WHEN e.name LIKE @q ESCAPE '\\' THEN 1 ELSE 2 END ASC, "
        : '';
      return `${nameMatch}e.rating_avg DESC, e.booking_count DESC, e.name ASC, e.id ASC`;
    }
  }
}
