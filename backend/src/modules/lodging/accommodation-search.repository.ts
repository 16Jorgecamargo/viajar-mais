import { Injectable } from '@nestjs/common';
import { AccommodationListQuery } from '@viajar/contracts';
import { DataSource } from 'typeorm';
import { PhotoRecord } from '../catalog/catalog.mappers';
import { buildAccommodationSearch } from './accommodation-search';

export interface AccommodationCardRow {
  id: string;
  slug: string;
  name: string;
  summary: string;
  rating_avg: number;
  rating_count: number;
  from_price: number | null;
  destination_id: string;
  destination_slug: string;
  destination_name: string;
  region_code: string;
  region_name: string;
  category_id: string;
  category_slug: string;
  category_name: string;
  category_icon: string | null;
}

export interface AmenityRow {
  owner_id: string;
  id: string;
  slug: string;
  name: string;
  icon: string | null;
}

export interface PhotoRow extends PhotoRecord {
  owner_id: string;
}

export interface AccommodationSearchResult {
  rows: AccommodationCardRow[];
  total: number;
  stayNights: number | null;
}

function placeholders(ids: string[], prefix: string): { sql: string; params: Record<string, string> } {
  const params: Record<string, string> = {};
  const sql = ids
    .map((id, index) => {
      params[`${prefix}${index}`] = id;
      return `@${prefix}${index}`;
    })
    .join(', ');
  return { sql, params };
}

@Injectable()
export class AccommodationSearchRepository {
  constructor(private readonly dataSource: DataSource) {}

  async search(query: AccommodationListQuery): Promise<AccommodationSearchResult> {
    const plan = buildAccommodationSearch(query);
    const offset = (query.page - 1) * query.pageSize;
    const select = [
      plan.withSql,
      'SELECT a.id AS id, a.slug AS slug, a.name AS name, a.summary AS summary,',
      'a.rating_avg AS rating_avg, a.rating_count AS rating_count,',
      `${plan.priceExpression} AS from_price,`,
      'd.id AS destination_id, d.slug AS destination_slug, d.name AS destination_name,',
      'r.code AS region_code, r.name AS region_name,',
      'c.id AS category_id, c.slug AS category_slug, c.name AS category_name, c.icon AS category_icon',
      plan.fromSql,
      plan.whereSql,
      plan.orderSql,
      'LIMIT @limit OFFSET @offset',
    ].join(' ');
    const count = [plan.withSql, 'SELECT COUNT(*) AS total', plan.fromSql, plan.whereSql].join(' ');
    const [rows, totals] = await Promise.all([
      this.dataSource.query(select, [{ ...plan.params, limit: query.pageSize, offset }]) as Promise<AccommodationCardRow[]>,
      this.dataSource.query(count, [plan.params]) as Promise<Array<{ total: number }>>,
    ]);
    return { rows, total: Number(totals[0]?.total ?? 0), stayNights: plan.stayNights };
  }

  async coverPhotos(ids: string[]): Promise<Map<string, PhotoRecord>> {
    const result = new Map<string, PhotoRecord>();
    if (ids.length === 0) return result;
    const list = placeholders(ids, 'id');
    const rows = (await this.dataSource.query(
      `SELECT accommodation_id AS owner_id, id, url, alt, sort_order AS sortOrder FROM accommodation_photo WHERE accommodation_id IN (${list.sql}) ORDER BY sort_order ASC, id ASC`,
      [list.params],
    )) as PhotoRow[];
    for (const row of rows) {
      if (!result.has(row.owner_id)) result.set(row.owner_id, row);
    }
    return result;
  }

  async topAmenities(ids: string[], limit: number): Promise<Map<string, AmenityRow[]>> {
    const result = new Map<string, AmenityRow[]>();
    if (ids.length === 0) return result;
    const list = placeholders(ids, 'id');
    const rows = (await this.dataSource.query(
      `SELECT aa.accommodation_id AS owner_id, am.id AS id, am.slug AS slug, am.name AS name, am.icon AS icon FROM accommodation_amenity aa JOIN amenity am ON am.id = aa.amenity_id WHERE aa.accommodation_id IN (${list.sql}) ORDER BY am.name ASC`,
      [list.params],
    )) as AmenityRow[];
    for (const row of rows) {
      const current = result.get(row.owner_id) ?? [];
      if (current.length < limit) current.push(row);
      result.set(row.owner_id, current);
    }
    return result;
  }
}
