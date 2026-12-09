import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';

export interface UpcomingRow {
  reservationId: string;
  code: string;
  kind: string;
  status: string;
  listingName: string;
  guestName: string;
  startsAt: string;
  guests: number;
}

export interface RecentReviewRow {
  id: string;
  rating: number;
  title: string;
  comment: string;
  authorName: string;
  listingName: string;
  partnerReply: string | null;
  createdAt: string;
}

@Injectable()
export class PartnerDashboardRepository {
  constructor(private readonly dataSource: DataSource) {}

  findPartnerByUser(userId: string): Promise<PartnerProfile | null> {
    return this.dataSource.getRepository(PartnerProfile).findOne({ where: { userId } });
  }

  async updateProfile(id: string, changes: Partial<Pick<PartnerProfile, 'tradeName' | 'phone' | 'description'>>): Promise<void> {
    await this.dataSource.getRepository(PartnerProfile).update({ id }, changes);
  }

  async listingCounts(partnerId: string): Promise<{
    accommodations: number;
    publishedAccommodations: number;
    experiences: number;
    publishedExperiences: number;
  }> {
    const [row] = await this.dataSource.query(
      `SELECT
         (SELECT COUNT(*) FROM "accommodation" WHERE "partner_id" = ? AND "deleted_at" IS NULL) AS accommodations,
         (SELECT COUNT(*) FROM "accommodation" WHERE "partner_id" = ? AND "deleted_at" IS NULL AND "status" = 'published') AS publishedAccommodations,
         (SELECT COUNT(*) FROM "experience" WHERE "partner_id" = ? AND "deleted_at" IS NULL) AS experiences,
         (SELECT COUNT(*) FROM "experience" WHERE "partner_id" = ? AND "deleted_at" IS NULL AND "status" = 'published') AS publishedExperiences`,
      [partnerId, partnerId, partnerId, partnerId],
    );
    return {
      accommodations: Number(row.accommodations),
      publishedAccommodations: Number(row.publishedAccommodations),
      experiences: Number(row.experiences),
      publishedExperiences: Number(row.publishedExperiences),
    };
  }

  async upcomingStays(partnerId: string, from: string, to: string): Promise<UpcomingRow[]> {
    return this.dataSource.query(
      `SELECT r."id" AS reservationId, r."code" AS code, r."kind" AS kind, r."status" AS status, a."name" AS listingName,
              u."name" AS guestName, r."check_in" AS startsAt, r."guests" AS guests
       FROM "reservation" r
       JOIN "accommodation" a ON a."id" = r."accommodation_id"
       JOIN "user" u ON u."id" = r."user_id"
       WHERE a."partner_id" = ? AND r."status" IN ('confirmed', 'pending_payment')
         AND r."check_in" >= ? AND r."check_in" <= ?
       ORDER BY r."check_in" ASC, r."code" ASC`,
      [partnerId, from, to],
    );
  }

  async upcomingSessions(partnerId: string, start: string, end: string): Promise<UpcomingRow[]> {
    return this.dataSource.query(
      `SELECT r."id" AS reservationId, r."code" AS code, r."kind" AS kind, r."status" AS status, e."name" AS listingName,
              u."name" AS guestName, MIN(s."starts_at") AS startsAt, r."guests" AS guests
       FROM "reservation" r
       JOIN "experience" e ON e."id" = r."experience_id"
       JOIN "user" u ON u."id" = r."user_id"
       JOIN "reservation_item" ri ON ri."reservation_id" = r."id"
       JOIN "experience_session" s ON s."id" = ri."session_id"
       WHERE e."partner_id" = ? AND r."status" IN ('confirmed', 'pending_payment')
         AND s."starts_at" >= ? AND s."starts_at" < ?
       GROUP BY r."id", r."code", r."kind", r."status", e."name", u."name", r."guests"
       ORDER BY startsAt ASC, r."code" ASC`,
      [partnerId, start, end],
    );
  }

  async recentReviews(partnerId: string, limit: number): Promise<RecentReviewRow[]> {
    return this.dataSource.query(
      `SELECT rv."id" AS id, rv."rating" AS rating, rv."title" AS title, rv."comment" AS comment, u."name" AS authorName,
              COALESCE(a."name", e."name", '') AS listingName, rv."partner_reply" AS partnerReply, rv."created_at" AS createdAt
       FROM "review" rv
       JOIN "user" u ON u."id" = rv."user_id"
       LEFT JOIN "accommodation" a ON a."id" = rv."accommodation_id"
       LEFT JOIN "experience" e ON e."id" = rv."experience_id"
       WHERE a."partner_id" = ? OR e."partner_id" = ?
       ORDER BY rv."created_at" DESC, rv."id" DESC
       LIMIT ?`,
      [partnerId, partnerId, limit],
    );
  }

  async rating(partnerId: string): Promise<{ average: number; count: number }> {
    const [row] = await this.dataSource.query(
      `SELECT COALESCE(SUM(x."rating_avg" * x."rating_count") / NULLIF(SUM(x."rating_count"), 0), 0) AS average,
              COALESCE(SUM(x."rating_count"), 0) AS count
       FROM (
         SELECT "rating_avg", "rating_count" FROM "accommodation" WHERE "partner_id" = ? AND "deleted_at" IS NULL
         UNION ALL SELECT "rating_avg", "rating_count" FROM "experience" WHERE "partner_id" = ? AND "deleted_at" IS NULL
       ) x`,
      [partnerId, partnerId],
    );
    return { average: Math.round(Number(row.average) * 100) / 100, count: Number(row.count) };
  }
}
