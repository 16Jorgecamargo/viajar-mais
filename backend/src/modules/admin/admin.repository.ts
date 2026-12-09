import { Injectable } from '@nestjs/common';
import { RoleCode, UserStatus } from '@viajar/contracts';
import { Brackets, DataSource, EntityManager, In, IsNull } from 'typeorm';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';
import { User } from '../users/entities/user.entity';

export interface UserFilter {
  q?: string;
  role?: RoleCode;
  status?: UserStatus;
}

export interface AuditFilter {
  actorId?: string;
  action?: string;
  entity?: string;
  start?: string;
  end?: string;
}

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (match) => `\\${match}`);
}

@Injectable()
export class AdminRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  async userCounts(): Promise<{ total: number; active: number; suspended: number }> {
    const [row] = await this.dataSource.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN "status" = 'active' THEN 1 ELSE 0 END), 0) AS active,
              COALESCE(SUM(CASE WHEN "status" = 'suspended' THEN 1 ELSE 0 END), 0) AS suspended
       FROM "user" WHERE "deleted_at" IS NULL`,
    );
    return { total: Number(row.total), active: Number(row.active), suspended: Number(row.suspended) };
  }

  async partnerCounts(): Promise<{ approved: number; pending: number; total: number }> {
    const [row] = await this.dataSource.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN "status" = 'approved' THEN 1 ELSE 0 END), 0) AS approved,
              COALESCE(SUM(CASE WHEN "status" = 'pending' THEN 1 ELSE 0 END), 0) AS pending
       FROM "partner_profile"`,
    );
    return { approved: Number(row.approved), pending: Number(row.pending), total: Number(row.total) };
  }

  async listingCounts(): Promise<{
    publishedAccommodations: number;
    totalAccommodations: number;
    publishedExperiences: number;
    totalExperiences: number;
  }> {
    const [row] = await this.dataSource.query(
      `SELECT
         (SELECT COUNT(*) FROM "accommodation" WHERE "deleted_at" IS NULL AND "status" = 'published') AS publishedAccommodations,
         (SELECT COUNT(*) FROM "accommodation" WHERE "deleted_at" IS NULL) AS totalAccommodations,
         (SELECT COUNT(*) FROM "experience" WHERE "deleted_at" IS NULL AND "status" = 'published') AS publishedExperiences,
         (SELECT COUNT(*) FROM "experience" WHERE "deleted_at" IS NULL) AS totalExperiences`,
    );
    return {
      publishedAccommodations: Number(row.publishedAccommodations),
      totalAccommodations: Number(row.totalAccommodations),
      publishedExperiences: Number(row.publishedExperiences),
      totalExperiences: Number(row.totalExperiences),
    };
  }

  async topExperiences(limit: number): Promise<{ id: string; slug: string; name: string; bookings: number; revenueCents: number }[]> {
    const rows: { id: string; slug: string; name: string; bookings: number; revenueCents: number }[] = await this.dataSource.query(
      `SELECT e."id" AS id, e."slug" AS slug, e."name" AS name, COUNT(r."id") AS bookings,
              COALESCE(SUM(r."total_cents" - r."refund_cents"), 0) AS revenueCents
       FROM "reservation" r
       JOIN "experience" e ON e."id" = r."experience_id"
       WHERE r."status" IN ('confirmed', 'completed')
       GROUP BY e."id", e."slug", e."name"
       ORDER BY bookings DESC, revenueCents DESC, e."name" ASC
       LIMIT ?`,
      [limit],
    );
    return rows.map((row) => ({ ...row, bookings: Number(row.bookings), revenueCents: Number(row.revenueCents) }));
  }

  async accommodationRating(): Promise<{ average: number; count: number }> {
    const [row] = await this.dataSource.query(
      `SELECT COALESCE(SUM("rating_avg" * "rating_count") / NULLIF(SUM("rating_count"), 0), 0) AS average,
              COALESCE(SUM("rating_count"), 0) AS count
       FROM "accommodation"
       WHERE "deleted_at" IS NULL AND "status" = 'published' AND "rating_count" > 0`,
    );
    return { average: Math.round(Number(row.average) * 100) / 100, count: Number(row.count) };
  }

  async reservationsPerDay(start: string, end: string): Promise<{ date: string; count: number }[]> {
    const rows: { date: string; count: number }[] = await this.dataSource.query(
      `SELECT date("created_at", '-3 hours') AS date, COUNT(*) AS count
       FROM "reservation"
       WHERE "created_at" >= ? AND "created_at" < ?
       GROUP BY date("created_at", '-3 hours')`,
      [start, end],
    );
    return rows.map((row) => ({ date: row.date, count: Number(row.count) }));
  }

  async listUsers(filter: UserFilter, page: number, pageSize: number): Promise<[User[], number]> {
    const query = this.dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'role')
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    if (filter.status) query.andWhere('user.status = :status', { status: filter.status });
    if (filter.role) {
      query.andWhere(
        'EXISTS (SELECT 1 FROM "user_role" filter_role WHERE filter_role."user_id" = "user"."id" AND filter_role."role_code" = :role)',
        { role: filter.role },
      );
    }
    if (filter.q) {
      const term = `%${escapeLike(filter.q.toLowerCase())}%`;
      query.andWhere(
        new Brackets((where) => {
          where
            .where("LOWER(user.name) LIKE :term ESCAPE '\\'", { term })
            .orWhere("LOWER(user.email) LIKE :term ESCAPE '\\'", { term });
        }),
      );
    }
    return query.getManyAndCount();
  }

  findUser(id: string, manager?: EntityManager): Promise<User | null> {
    return (manager ?? this.dataSource.manager).getRepository(User).findOne({ where: { id }, relations: { roles: true } });
  }

  async partnersByUser(userIds: string[]): Promise<Map<string, PartnerProfile>> {
    const result = new Map<string, PartnerProfile>();
    if (userIds.length === 0) return result;
    const profiles = await this.dataSource.getRepository(PartnerProfile).find({ where: { userId: In(userIds) } });
    for (const profile of profiles) result.set(profile.userId, profile);
    return result;
  }

  async updateUserStatus(userId: string, status: UserStatus, manager: EntityManager): Promise<void> {
    await manager.getRepository(User).update({ id: userId }, { status });
  }

  async revokeRefreshTokens(userId: string, manager: EntityManager): Promise<number> {
    const result = await manager
      .getRepository(RefreshToken)
      .update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
    return result.affected ?? 0;
  }

  async replaceRoles(userId: string, roles: RoleCode[], manager: EntityManager): Promise<void> {
    await manager.query(`DELETE FROM "user_role" WHERE "user_id" = ?`, [userId]);
    for (const role of roles) {
      await manager.query(`INSERT INTO "user_role" ("user_id", "role_code") VALUES (?, ?)`, [userId, role]);
    }
  }

  async listAuditLogs(filter: AuditFilter, page: number, pageSize: number): Promise<[AuditLog[], number]> {
    const query = this.dataSource
      .getRepository(AuditLog)
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.actor', 'actor')
      .orderBy('log.createdAt', 'DESC')
      .addOrderBy('log.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    if (filter.actorId) query.andWhere('log.actorId = :actorId', { actorId: filter.actorId });
    if (filter.action) query.andWhere('log.action = :action', { action: filter.action });
    if (filter.entity) query.andWhere('log.entity = :entity', { entity: filter.entity });
    if (filter.start) query.andWhere('log.createdAt >= :start', { start: filter.start });
    if (filter.end) query.andWhere('log.createdAt < :end', { end: filter.end });
    return query.getManyAndCount();
  }
}
