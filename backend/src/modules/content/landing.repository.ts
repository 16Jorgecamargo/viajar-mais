import { Injectable } from '@nestjs/common';
import { CategoryScope } from '@viajar/contracts';
import { DataSource } from 'typeorm';

export interface RegionRow {
  code: string;
  name: string;
  description: string;
  color: string;
  sortOrder: number;
  destinationCount: number;
  accommodationCount: number;
  experienceCount: number;
}

export interface FeaturedDestinationRow {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  coverImage: string | null;
  bestSeason: string | null;
  mapX: number | null;
  mapY: number | null;
  regionCode: string;
  regionName: string;
  regionColor: string;
  accommodationCount: number;
  experienceCount: number;
}

export interface DestinationCategoryRow {
  destinationId: string;
  id: string;
  scope: CategoryScope;
  slug: string;
  name: string;
}

export interface TestimonialRow {
  id: string;
  rating: number;
  title: string;
  comment: string;
  authorName: string;
  authorCity: string | null;
  accommodationName: string | null;
  accommodationSlug: string | null;
  experienceName: string | null;
  experienceSlug: string | null;
  createdAt: string;
  coverImage: string | null;
}

export interface StatsRow {
  publishedAccommodations: number;
  publishedExperiences: number;
  publishedDestinations: number;
  approvedPartners: number;
}

const publishedAccommodationsIn = (column: string) =>
  `(SELECT COUNT(*) FROM "accommodation" a JOIN "destination" ad ON ad."id" = a."destination_id" WHERE ${column} AND a."status" = 'published' AND a."deleted_at" IS NULL)`;
const publishedExperiencesIn = (column: string) =>
  `(SELECT COUNT(*) FROM "experience" e JOIN "destination" ed ON ed."id" = e."destination_id" WHERE ${column} AND e."status" = 'published' AND e."deleted_at" IS NULL)`;

@Injectable()
export class LandingRepository {
  constructor(private readonly dataSource: DataSource) {}

  async regions(): Promise<RegionRow[]> {
    const rows: RegionRow[] = await this.dataSource.query(
      `SELECT r."code" AS code, r."name" AS name, r."description" AS description, r."color" AS color, r."sort_order" AS sortOrder,
              (SELECT COUNT(*) FROM "destination" d WHERE d."region_code" = r."code" AND d."status" = 'published') AS destinationCount,
              ${publishedAccommodationsIn('ad."region_code" = r."code"')} AS accommodationCount,
              ${publishedExperiencesIn('ed."region_code" = r."code"')} AS experienceCount
       FROM "region" r
       ORDER BY r."sort_order" ASC, r."name" ASC`,
    );
    return rows.map((row) => ({
      ...row,
      sortOrder: Number(row.sortOrder),
      destinationCount: Number(row.destinationCount),
      accommodationCount: Number(row.accommodationCount),
      experienceCount: Number(row.experienceCount),
    }));
  }

  async featuredDestinations(): Promise<FeaturedDestinationRow[]> {
    const rows: FeaturedDestinationRow[] = await this.dataSource.query(
      `SELECT d."id" AS id, d."slug" AS slug, d."name" AS name, d."summary" AS summary, d."cover_image" AS coverImage,
              d."best_season" AS bestSeason, d."map_x" AS mapX, d."map_y" AS mapY,
              r."code" AS regionCode, r."name" AS regionName, r."color" AS regionColor,
              ${publishedAccommodationsIn('ad."id" = d."id"')} AS accommodationCount,
              ${publishedExperiencesIn('ed."id" = d."id"')} AS experienceCount
       FROM "destination" d
       JOIN "region" r ON r."code" = d."region_code"
       WHERE d."status" = 'published' AND d."is_featured" = 1
       ORDER BY r."sort_order" ASC, d."name" ASC`,
    );
    return rows.map((row) => ({
      ...row,
      mapX: row.mapX === null ? null : Number(row.mapX),
      mapY: row.mapY === null ? null : Number(row.mapY),
      accommodationCount: Number(row.accommodationCount),
      experienceCount: Number(row.experienceCount),
    }));
  }

  async destinationCategories(destinationIds: string[]): Promise<DestinationCategoryRow[]> {
    if (destinationIds.length === 0) return [];
    const placeholders = destinationIds.map(() => '?').join(', ');
    return this.dataSource.query(
      `SELECT DISTINCT tagged.destinationId AS destinationId, c."id" AS id, c."scope" AS scope, c."slug" AS slug, c."name" AS name
       FROM (
         SELECT d."id" AS destinationId, d."category_id" AS categoryId FROM "destination" d WHERE d."id" IN (${placeholders})
         UNION
         SELECT a."destination_id", a."category_id" FROM "accommodation" a
           WHERE a."destination_id" IN (${placeholders}) AND a."status" = 'published' AND a."deleted_at" IS NULL
         UNION
         SELECT e."destination_id", e."category_id" FROM "experience" e
           WHERE e."destination_id" IN (${placeholders}) AND e."status" = 'published' AND e."deleted_at" IS NULL
       ) tagged
       JOIN "category" c ON c."id" = tagged.categoryId
       ORDER BY CASE c."scope" WHEN 'destination' THEN 0 WHEN 'experience' THEN 1 ELSE 2 END ASC, c."name" ASC`,
      [...destinationIds, ...destinationIds, ...destinationIds],
    );
  }

  async testimonials(limit: number): Promise<TestimonialRow[]> {
    return this.dataSource.query(
      `SELECT ranked.id, ranked.rating, ranked.title, ranked.comment, ranked.authorName, ranked.authorCity,
              ranked.accommodationName, ranked.accommodationSlug, ranked.experienceName, ranked.experienceSlug,
              ranked.createdAt, ranked.coverImage
       FROM (
       SELECT rv."id" AS id, rv."rating" AS rating, rv."title" AS title, rv."comment" AS comment,
              u."name" AS authorName, up."city" AS authorCity,
              a."name" AS accommodationName, a."slug" AS accommodationSlug,
              e."name" AS experienceName, e."slug" AS experienceSlug, rv."created_at" AS createdAt,
              COALESCE(
                (SELECT ap."url" FROM "accommodation_photo" ap WHERE ap."accommodation_id" = a."id" ORDER BY ap."sort_order" ASC, ap."id" ASC LIMIT 1),
                (SELECT ep."url" FROM "experience_photo" ep WHERE ep."experience_id" = e."id" ORDER BY ep."sort_order" ASC, ep."id" ASC LIMIT 1),
                (SELECT d."cover_image" FROM "destination" d WHERE d."id" = COALESCE(a."destination_id", e."destination_id"))
              ) AS coverImage,
              ROW_NUMBER() OVER (PARTITION BY rv."user_id" ORDER BY rv."rating" DESC, rv."created_at" DESC, rv."id" DESC) AS authorRank
       FROM "review" rv
       JOIN "user" u ON u."id" = rv."user_id"
       LEFT JOIN "user_profile" up ON up."user_id" = u."id"
       LEFT JOIN "accommodation" a ON a."id" = rv."accommodation_id"
       LEFT JOIN "experience" e ON e."id" = rv."experience_id"
       WHERE rv."status" = 'published' AND rv."rating" >= 4 AND TRIM(rv."comment") <> ''
         AND u."deleted_at" IS NULL
         AND ((a."id" IS NOT NULL AND a."status" = 'published' AND a."deleted_at" IS NULL)
           OR (e."id" IS NOT NULL AND e."status" = 'published' AND e."deleted_at" IS NULL))
       ) ranked
       ORDER BY ranked.authorRank ASC, ranked.rating DESC, ranked.createdAt DESC, ranked.id DESC
       LIMIT ?`,
      [limit],
    );
  }

  async stats(): Promise<StatsRow> {
    const [row] = await this.dataSource.query(
      `SELECT
         (SELECT COUNT(*) FROM "accommodation" WHERE "status" = 'published' AND "deleted_at" IS NULL) AS publishedAccommodations,
         (SELECT COUNT(*) FROM "experience" WHERE "status" = 'published' AND "deleted_at" IS NULL) AS publishedExperiences,
         (SELECT COUNT(*) FROM "destination" WHERE "status" = 'published') AS publishedDestinations,
         (SELECT COUNT(*) FROM "partner_profile" WHERE "status" = 'approved') AS approvedPartners`,
    );
    return {
      publishedAccommodations: Number(row?.publishedAccommodations ?? 0),
      publishedExperiences: Number(row?.publishedExperiences ?? 0),
      publishedDestinations: Number(row?.publishedDestinations ?? 0),
      approvedPartners: Number(row?.approvedPartners ?? 0),
    };
  }
}
