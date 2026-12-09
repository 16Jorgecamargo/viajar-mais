import { Injectable } from '@nestjs/common';
import { Paginated, ReviewSort } from '@viajar/contracts';
import { Brackets, DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { Experience } from '../experiences/entities/experience.entity';
import { Accommodation } from '../lodging/entities/accommodation.entity';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { runSerialTransaction } from '../reservations/serial-transaction';
import { ReviewReport } from './entities/review-report.entity';
import { Review } from './entities/review.entity';

@Injectable()
export class ReviewsRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return runSerialTransaction(this.dataSource, work);
  }

  findReservationByCode(code: string, manager: EntityManager): Promise<Reservation | null> {
    return manager
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .leftJoinAndSelect('reservation.accommodation', 'accommodation')
      .leftJoinAndSelect('accommodation.partner', 'accommodationPartner')
      .leftJoinAndSelect('reservation.experience', 'experience')
      .leftJoinAndSelect('experience.partner', 'experiencePartner')
      .where('reservation.code = :code', { code })
      .withDeleted()
      .getOne();
  }

  reviewExistsForReservation(reservationId: string, manager: EntityManager): Promise<boolean> {
    return manager.getRepository(Review).exists({ where: { reservationId } });
  }

  async saveReview(values: Partial<Review>, manager: EntityManager): Promise<Review> {
    const repository = manager.getRepository(Review);
    return repository.save(repository.create(values));
  }

  findReview(id: string, manager: EntityManager = this.dataSource.manager): Promise<Review | null> {
    return this.reviewQuery(manager).where('review.id = :id', { id }).getOne();
  }

  async recomputeRating(review: Pick<Review, 'accommodationId' | 'experienceId'>, manager: EntityManager): Promise<void> {
    const isLodging = !!review.accommodationId;
    const column = isLodging ? 'accommodation_id' : 'experience_id';
    const listingId = isLodging ? review.accommodationId : review.experienceId;
    const [stats] = await manager.query(
      `SELECT COALESCE(ROUND(AVG("rating"), 2), 0) AS "avg", COUNT(*) AS "count" FROM "review" WHERE "${column}" = ? AND "status" = 'published'`,
      [listingId],
    );
    await manager
      .createQueryBuilder()
      .update(isLodging ? Accommodation : Experience)
      .set({ ratingAvg: Number(stats.avg), ratingCount: Number(stats.count) })
      .where('id = :listingId', { listingId })
      .execute();
  }

  listPublished(
    target: { accommodationId?: string; experienceId?: string },
    sort: ReviewSort,
    page: number,
    pageSize: number,
  ): Promise<Paginated<Review>> {
    const query = this.reviewQuery(this.dataSource.manager).where('review.status = :status', { status: 'published' });
    if (target.accommodationId) query.andWhere('review.accommodationId = :id', { id: target.accommodationId });
    if (target.experienceId) query.andWhere('review.experienceId = :id', { id: target.experienceId });
    if (sort === 'rating_desc') query.orderBy('review.rating', 'DESC').addOrderBy('review.createdAt', 'DESC');
    else if (sort === 'rating_asc') query.orderBy('review.rating', 'ASC').addOrderBy('review.createdAt', 'DESC');
    else query.orderBy('review.createdAt', 'DESC');
    query.addOrderBy('review.id', 'DESC');
    return paginate(query, page, pageSize);
  }

  listByUser(userId: string, page: number, pageSize: number): Promise<Paginated<Review>> {
    const query = this.reviewQuery(this.dataSource.manager)
      .where('review.userId = :userId', { userId })
      .orderBy('review.createdAt', 'DESC')
      .addOrderBy('review.id', 'DESC');
    return paginate(query, page, pageSize);
  }

  listForPartner(partnerId: string, page: number, pageSize: number): Promise<Paginated<Review>> {
    const query = this.reviewQuery(this.dataSource.manager)
      .where(
        new Brackets((where) =>
          where
            .where('accommodation.partnerId = :partnerId', { partnerId })
            .orWhere('experience.partnerId = :partnerId', { partnerId }),
        ),
      )
      .orderBy('review.createdAt', 'DESC')
      .addOrderBy('review.id', 'DESC');
    return paginate(query, page, pageSize);
  }

  listPendingReservations(userId: string): Promise<Reservation[]> {
    return this.dataSource
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .leftJoinAndSelect('reservation.accommodation', 'accommodation')
      .leftJoinAndSelect('reservation.experience', 'experience')
      .leftJoin(Review, 'review', 'review.reservation_id = reservation.id')
      .where('reservation.userId = :userId AND reservation.status = :status', { userId, status: 'completed' })
      .andWhere('review.id IS NULL')
      .withDeleted()
      .orderBy('reservation.completedAt', 'DESC')
      .addOrderBy('reservation.id', 'DESC')
      .getMany();
  }

  findPartnerByUser(userId: string): Promise<PartnerProfile | null> {
    return this.dataSource.getRepository(PartnerProfile).findOne({ where: { userId } });
  }

  reportExists(reviewId: string, reporterId: string, manager: EntityManager): Promise<boolean> {
    return manager.getRepository(ReviewReport).exists({ where: { reviewId, reporterId } });
  }

  async saveReport(values: Partial<ReviewReport>, manager: EntityManager): Promise<ReviewReport> {
    const repository = manager.getRepository(ReviewReport);
    return repository.save(repository.create(values));
  }

  findReport(id: string, manager: EntityManager = this.dataSource.manager): Promise<ReviewReport | null> {
    return this.reportQuery(manager).where('report.id = :id', { id }).getOne();
  }

  listReports(status: string | undefined, page: number, pageSize: number): Promise<Paginated<ReviewReport>> {
    const query = this.reportQuery(this.dataSource.manager).orderBy('report.createdAt', 'DESC').addOrderBy('report.id', 'DESC');
    if (status) query.where('report.status = :status', { status });
    return paginate(query, page, pageSize);
  }

  async resolveOpenReports(
    reviewId: string,
    values: Pick<ReviewReport, 'status' | 'resolvedBy' | 'resolvedAt' | 'resolutionNote'>,
    manager: EntityManager,
  ): Promise<void> {
    await manager
      .createQueryBuilder()
      .update(ReviewReport)
      .set(values)
      .where('review_id = :reviewId AND status = :open', { reviewId, open: 'open' })
      .execute();
  }

  async findAdminIds(manager: EntityManager): Promise<string[]> {
    const rows: { userId: string }[] = await manager.query(
      `SELECT "user_role"."user_id" AS "userId" FROM "user_role" INNER JOIN "user" ON "user"."id" = "user_role"."user_id" WHERE "user_role"."role_code" = 'admin' AND "user"."deleted_at" IS NULL AND "user"."status" = 'active'`,
    );
    return rows.map((row) => row.userId);
  }

  private reviewQuery(manager: EntityManager): SelectQueryBuilder<Review> {
    return manager
      .getRepository(Review)
      .createQueryBuilder('review')
      .innerJoinAndSelect('review.user', 'author')
      .leftJoinAndSelect('author.profile', 'authorProfile')
      .leftJoinAndSelect('review.accommodation', 'accommodation')
      .leftJoinAndSelect('accommodation.partner', 'accommodationPartner')
      .leftJoinAndSelect('review.experience', 'experience')
      .leftJoinAndSelect('experience.partner', 'experiencePartner')
      .withDeleted();
  }

  private reportQuery(manager: EntityManager): SelectQueryBuilder<ReviewReport> {
    return manager
      .getRepository(ReviewReport)
      .createQueryBuilder('report')
      .innerJoinAndSelect('report.reporter', 'reporter')
      .innerJoinAndSelect('report.review', 'review')
      .innerJoinAndSelect('review.user', 'author')
      .leftJoinAndSelect('author.profile', 'authorProfile')
      .leftJoinAndSelect('review.accommodation', 'accommodation')
      .leftJoinAndSelect('review.experience', 'experience')
      .withDeleted();
  }
}
