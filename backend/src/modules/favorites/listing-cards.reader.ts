import { Injectable } from '@nestjs/common';
import { FavoriteTarget, ServiceCard } from '@viajar/contracts';
import { DataSource, EntityManager } from 'typeorm';

export interface ListingRef {
  target: FavoriteTarget;
  id: string;
}

export interface ListingRow extends ServiceCard {
  categoryId: string | null;
  categorySlug: string | null;
  destinationCategorySlug: string | null;
  destinationCoverImage: string | null;
  partnerId: string;
}

export interface ListingQuery {
  ids?: string[];
  publishedOnly?: boolean;
  orderByPopularity?: boolean;
  limit?: number;
}

interface RawListingRow {
  id: string;
  slug: string;
  name: string;
  summary: string;
  ratingAvg: number | null;
  ratingCount: number | null;
  bookingCount: number | null;
  fromPriceCents: number | null;
  status: string;
  deletedAt: string | null;
  coverImage: string | null;
  coverAlt: string | null;
  destinationId: string;
  destinationSlug: string;
  destinationName: string;
  regionCode: string;
  regionName: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  destinationCategorySlug: string | null;
  destinationCoverImage: string | null;
  partnerId: string;
}

const sources: Record<FavoriteTarget, { table: string; photoTable: string; photoOwner: string; price: string }> = {
  accommodation: {
    table: 'accommodation',
    photoTable: 'accommodation_photo',
    photoOwner: 'accommodation_id',
    price: `COALESCE(l."min_price_cents", (SELECT MIN(u."base_price_cents") FROM "accommodation_unit" u WHERE u."accommodation_id" = l."id" AND u."active" = 1))`,
  },
  experience: {
    table: 'experience',
    photoTable: 'experience_photo',
    photoOwner: 'experience_id',
    price: `l."price_per_person_cents"`,
  },
};

export function listingKey(target: FavoriteTarget, id: string): string {
  return `${target}:${id}`;
}

export function toServiceCard(row: ListingRow): ServiceCard {
  return {
    target: row.target,
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    coverImage: row.coverImage,
    coverAlt: row.coverAlt,
    destination: row.destination,
    categoryName: row.categoryName,
    ratingAvg: row.ratingAvg,
    ratingCount: row.ratingCount,
    bookingCount: row.bookingCount,
    fromPriceCents: row.fromPriceCents,
    available: row.available,
  };
}

@Injectable()
export class ListingCardsReader {
  constructor(private readonly dataSource: DataSource) {}

  async find(target: FavoriteTarget, query: ListingQuery = {}, manager?: EntityManager): Promise<ListingRow[]> {
    if (query.ids && query.ids.length === 0) return [];
    const source = sources[target];
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (query.ids) {
      conditions.push(`l."id" IN (${query.ids.map(() => '?').join(', ')})`);
      params.push(...query.ids);
    }
    if (query.publishedOnly) {
      conditions.push(`l."status" = 'published' AND l."deleted_at" IS NULL`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const order = query.orderByPopularity
      ? `ORDER BY l."rating_avg" DESC, l."booking_count" DESC, l."rating_count" DESC, l."name" ASC`
      : `ORDER BY l."name" ASC`;
    const limit = query.limit ? `LIMIT ${Math.max(1, Math.trunc(query.limit))}` : '';
    const rows: RawListingRow[] = await (manager ?? this.dataSource.manager).query(
      `SELECT l."id" AS id, l."slug" AS slug, l."name" AS name, l."summary" AS summary,
              l."rating_avg" AS ratingAvg, l."rating_count" AS ratingCount, l."booking_count" AS bookingCount,
              ${source.price} AS fromPriceCents, l."status" AS status, l."deleted_at" AS deletedAt,
              (SELECT p."url" FROM "${source.photoTable}" p WHERE p."${source.photoOwner}" = l."id" ORDER BY p."sort_order" ASC, p."id" ASC LIMIT 1) AS coverImage,
              (SELECT p."alt" FROM "${source.photoTable}" p WHERE p."${source.photoOwner}" = l."id" ORDER BY p."sort_order" ASC, p."id" ASC LIMIT 1) AS coverAlt,
              d."id" AS destinationId, d."slug" AS destinationSlug, d."name" AS destinationName,
              d."region_code" AS regionCode, r."name" AS regionName, d."cover_image" AS destinationCoverImage,
              c."id" AS categoryId, c."name" AS categoryName, c."slug" AS categorySlug, dc."slug" AS destinationCategorySlug,
              l."partner_id" AS partnerId
       FROM "${source.table}" l
       JOIN "destination" d ON d."id" = l."destination_id"
       JOIN "region" r ON r."code" = d."region_code"
       LEFT JOIN "category" c ON c."id" = l."category_id"
       LEFT JOIN "category" dc ON dc."id" = d."category_id"
       ${where}
       ${order}
       ${limit}`,
      params,
    );
    return rows.map((row) => this.toListingRow(target, row));
  }

  async cardsFor(refs: ListingRef[], manager?: EntityManager): Promise<Map<string, ServiceCard>> {
    const result = new Map<string, ServiceCard>();
    for (const target of ['accommodation', 'experience'] as const) {
      const ids = [...new Set(refs.filter((ref) => ref.target === target).map((ref) => ref.id))];
      if (ids.length === 0) continue;
      const rows = await this.find(target, { ids }, manager);
      for (const row of rows) result.set(listingKey(target, row.id), toServiceCard(row));
    }
    return result;
  }

  private toListingRow(target: FavoriteTarget, row: RawListingRow): ListingRow {
    return {
      target,
      id: row.id,
      slug: row.slug,
      name: row.name,
      summary: row.summary,
      coverImage: row.coverImage,
      coverAlt: row.coverAlt,
      destination: {
        id: row.destinationId,
        slug: row.destinationSlug,
        name: row.destinationName,
        regionCode: row.regionCode,
        regionName: row.regionName,
      },
      categoryName: row.categoryName,
      ratingAvg: Math.round(Number(row.ratingAvg ?? 0) * 100) / 100,
      ratingCount: Number(row.ratingCount ?? 0),
      bookingCount: Number(row.bookingCount ?? 0),
      fromPriceCents: row.fromPriceCents === null || row.fromPriceCents === undefined ? null : Number(row.fromPriceCents),
      available: row.status === 'published' && !row.deletedAt,
      categoryId: row.categoryId,
      categorySlug: row.categorySlug,
      destinationCategorySlug: row.destinationCategorySlug,
      destinationCoverImage: row.destinationCoverImage ?? null,
      partnerId: row.partnerId,
    };
  }
}
