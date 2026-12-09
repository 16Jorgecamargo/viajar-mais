import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface HistoryEntry {
  listingId: string;
  destinationId: string;
  regionCode: string;
  categorySlug: string | null;
  destinationCategorySlug: string | null;
}

export interface DestinationCandidateRow {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  coverImage: string | null;
  regionCode: string;
  regionName: string;
  categoryName: string | null;
  categorySlug: string | null;
  bookingCount: number;
  ratingAvg: number;
  ratingCount: number;
  fromPriceCents: number | null;
}

@Injectable()
export class RecommendationsRepository {
  constructor(private readonly dataSource: DataSource) {}

  interests(userId: string): Promise<{ slug: string; name: string }[]> {
    return this.dataSource.query(
      `SELECT c."slug" AS slug, c."name" AS name
       FROM "user_interest" ui JOIN "category" c ON c."id" = ui."category_id"
       WHERE ui."user_id" = ?
       ORDER BY ui."created_at" ASC, c."name" ASC`,
      [userId],
    );
  }

  history(userId: string): Promise<HistoryEntry[]> {
    return this.dataSource.query(
      `SELECT l."id" AS listingId, d."id" AS destinationId, d."region_code" AS regionCode,
              c."slug" AS categorySlug, dc."slug" AS destinationCategorySlug
       FROM (
         SELECT f."accommodation_id" AS listingId, 'accommodation' AS target FROM "favorite" f WHERE f."user_id" = ? AND f."accommodation_id" IS NOT NULL
         UNION SELECT f."experience_id", 'experience' FROM "favorite" f WHERE f."user_id" = ? AND f."experience_id" IS NOT NULL
         UNION SELECT r."accommodation_id", 'accommodation' FROM "reservation" r WHERE r."user_id" = ? AND r."accommodation_id" IS NOT NULL AND r."status" <> 'cancelled'
         UNION SELECT r."experience_id", 'experience' FROM "reservation" r WHERE r."user_id" = ? AND r."experience_id" IS NOT NULL AND r."status" <> 'cancelled'
       ) h
       JOIN (
         SELECT "id", "destination_id", "category_id", 'accommodation' AS target FROM "accommodation"
         UNION ALL SELECT "id", "destination_id", "category_id", 'experience' FROM "experience"
       ) l ON l."id" = h.listingId AND l.target = h.target
       JOIN "destination" d ON d."id" = l."destination_id"
       LEFT JOIN "category" c ON c."id" = l."category_id"
       LEFT JOIN "category" dc ON dc."id" = d."category_id"`,
      [userId, userId, userId, userId],
    );
  }

  async destinations(): Promise<DestinationCandidateRow[]> {
    const rows: DestinationCandidateRow[] = await this.dataSource.query(
      `SELECT d."id" AS id, d."slug" AS slug, d."name" AS name, d."summary" AS summary, d."cover_image" AS coverImage,
              d."region_code" AS regionCode, r."name" AS regionName, c."name" AS categoryName, c."slug" AS categorySlug,
              COALESCE((SELECT SUM(a."booking_count") FROM "accommodation" a WHERE a."destination_id" = d."id" AND a."status" = 'published' AND a."deleted_at" IS NULL), 0)
                + COALESCE((SELECT SUM(e."booking_count") FROM "experience" e WHERE e."destination_id" = d."id" AND e."status" = 'published' AND e."deleted_at" IS NULL), 0) AS bookingCount,
              COALESCE((SELECT SUM(x.rating_avg * x.rating_count) / NULLIF(SUM(x.rating_count), 0) FROM (
                 SELECT a."rating_avg" AS rating_avg, a."rating_count" AS rating_count FROM "accommodation" a WHERE a."destination_id" = d."id" AND a."status" = 'published' AND a."deleted_at" IS NULL
                 UNION ALL SELECT e."rating_avg", e."rating_count" FROM "experience" e WHERE e."destination_id" = d."id" AND e."status" = 'published' AND e."deleted_at" IS NULL
              ) x), 0) AS ratingAvg,
              COALESCE((SELECT SUM(a."rating_count") FROM "accommodation" a WHERE a."destination_id" = d."id" AND a."status" = 'published' AND a."deleted_at" IS NULL), 0)
                + COALESCE((SELECT SUM(e."rating_count") FROM "experience" e WHERE e."destination_id" = d."id" AND e."status" = 'published' AND e."deleted_at" IS NULL), 0) AS ratingCount,
              (SELECT MIN(a."min_price_cents") FROM "accommodation" a WHERE a."destination_id" = d."id" AND a."status" = 'published' AND a."deleted_at" IS NULL) AS fromPriceCents
       FROM "destination" d
       JOIN "region" r ON r."code" = d."region_code"
       LEFT JOIN "category" c ON c."id" = d."category_id"
       WHERE d."status" = 'published'`,
    );
    return rows.map((row) => ({
      ...row,
      bookingCount: Number(row.bookingCount ?? 0),
      ratingAvg: Math.round(Number(row.ratingAvg ?? 0) * 100) / 100,
      ratingCount: Number(row.ratingCount ?? 0),
      fromPriceCents: row.fromPriceCents === null || row.fromPriceCents === undefined ? null : Number(row.fromPriceCents),
    }));
  }
}
