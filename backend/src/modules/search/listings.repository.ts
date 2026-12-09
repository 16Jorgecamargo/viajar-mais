import { Injectable } from '@nestjs/common';
import { AdminListingQuery } from '@viajar/contracts';
import { DataSource } from 'typeorm';
import { escapeLike, SqlParams } from '../lodging/accommodation-search';

export interface ListingRow {
  id: string;
  type: 'accommodation' | 'experience';
  slug: string;
  name: string;
  status: string;
  rejection_reason: string | null;
  partner_id: string;
  partner_trade_name: string;
  destination_id: string;
  destination_name: string;
  destination_slug: string;
  updated_at: string;
}

function listingSelect(table: 'accommodation' | 'experience', filters: string): string {
  return [
    `SELECT l.id AS id, '${table}' AS type, l.slug AS slug, l.name AS name, l.status AS status,`,
    'l.rejection_reason AS rejection_reason, p.id AS partner_id, p.trade_name AS partner_trade_name,',
    'd.id AS destination_id, d.name AS destination_name, d.slug AS destination_slug, l.updated_at AS updated_at',
    `FROM ${table} l JOIN partner_profile p ON p.id = l.partner_id JOIN destination d ON d.id = l.destination_id`,
    `WHERE l.deleted_at IS NULL${filters}`,
  ].join(' ');
}

@Injectable()
export class ListingsRepository {
  constructor(private readonly dataSource: DataSource) {}

  async list(query: AdminListingQuery): Promise<{ rows: ListingRow[]; total: number }> {
    const params: SqlParams = {};
    let filters = '';
    if (query.status) {
      filters += ' AND l.status = @status';
      params.status = query.status;
    }
    if (query.q) {
      filters += " AND (l.name LIKE @q ESCAPE '\\' OR p.trade_name LIKE @q ESCAPE '\\')";
      params.q = `%${escapeLike(query.q)}%`;
    }
    const parts: string[] = [];
    if (query.type !== 'experience') parts.push(listingSelect('accommodation', filters));
    if (query.type !== 'accommodation') parts.push(listingSelect('experience', filters));
    const union = parts.join(' UNION ALL ');
    const rows = (await this.dataSource.query(
      `SELECT * FROM (${union}) listing ORDER BY CASE WHEN listing.status = 'pending_review' THEN 0 ELSE 1 END ASC, listing.updated_at DESC, listing.id ASC LIMIT @limit OFFSET @offset`,
      [{ ...params, limit: query.pageSize, offset: (query.page - 1) * query.pageSize }],
    )) as ListingRow[];
    const totals = (await this.dataSource.query(`SELECT COUNT(*) AS total FROM (${union}) listing`, [params])) as Array<{
      total: number;
    }>;
    return { rows, total: Number(totals[0]?.total ?? 0) };
  }
}
