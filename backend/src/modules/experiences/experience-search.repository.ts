import { Injectable } from '@nestjs/common';
import { ExperienceListQuery } from '@viajar/contracts';
import { DataSource } from 'typeorm';
import { PhotoRecord } from '../catalog/catalog.mappers';
import { PhotoRow } from '../lodging/accommodation-search.repository';
import { buildExperienceSearch } from './experience-search';

export interface ExperienceCardRow {
  id: string;
  slug: string;
  name: string;
  summary: string;
  duration_minutes: number;
  price_per_person_cents: number;
  max_capacity: number;
  rating_avg: number;
  rating_count: number;
  from_price: number;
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

@Injectable()
export class ExperienceSearchRepository {
  constructor(private readonly dataSource: DataSource) {}

  async search(query: ExperienceListQuery): Promise<{ rows: ExperienceCardRow[]; total: number }> {
    const plan = buildExperienceSearch(query);
    const offset = (query.page - 1) * query.pageSize;
    const select = [
      plan.withSql,
      'SELECT e.id AS id, e.slug AS slug, e.name AS name, e.summary AS summary,',
      'e.duration_minutes AS duration_minutes, e.price_per_person_cents AS price_per_person_cents,',
      'e.max_capacity AS max_capacity, e.rating_avg AS rating_avg, e.rating_count AS rating_count,',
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
      this.dataSource.query(select, [{ ...plan.params, limit: query.pageSize, offset }]) as Promise<ExperienceCardRow[]>,
      this.dataSource.query(count, [plan.params]) as Promise<Array<{ total: number }>>,
    ]);
    return { rows, total: Number(totals[0]?.total ?? 0) };
  }

  async coverPhotos(ids: string[]): Promise<Map<string, PhotoRecord>> {
    const result = new Map<string, PhotoRecord>();
    if (ids.length === 0) return result;
    const params: Record<string, string> = {};
    const list = ids
      .map((id, index) => {
        params[`id${index}`] = id;
        return `@id${index}`;
      })
      .join(', ');
    const rows = (await this.dataSource.query(
      `SELECT experience_id AS owner_id, id, url, alt, sort_order AS sortOrder FROM experience_photo WHERE experience_id IN (${list}) ORDER BY sort_order ASC, id ASC`,
      [params],
    )) as PhotoRow[];
    for (const row of rows) {
      if (!result.has(row.owner_id)) result.set(row.owner_id, row);
    }
    return result;
  }
}
