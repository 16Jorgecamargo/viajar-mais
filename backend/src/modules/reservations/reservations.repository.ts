import { Injectable } from '@nestjs/common';
import { Paginated, ReservationKind, ReservationStatus } from '@viajar/contracts';
import { Brackets, DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { ExperiencePhoto } from '../experiences/entities/experience-photo.entity';
import { ExperienceSession } from '../experiences/entities/experience-session.entity';
import { Experience } from '../experiences/entities/experience.entity';
import { AccommodationPhoto } from '../lodging/entities/accommodation-photo.entity';
import { AccommodationUnit } from '../lodging/entities/accommodation-unit.entity';
import { Accommodation } from '../lodging/entities/accommodation.entity';
import { Availability } from '../lodging/entities/availability.entity';
import { Coupon } from '../loyalty/entities/coupon.entity';
import { PartnerProfile } from '../partners/entities/partner-profile.entity';
import { PaymentTransaction } from '../payments/entities/payment-transaction.entity';
import { Receipt } from '../payments/entities/receipt.entity';
import { Review } from '../reviews/entities/review.entity';
import { User } from '../users/entities/user.entity';
import { ReservationItem } from './entities/reservation-item.entity';
import { Reservation } from './entities/reservation.entity';
import { runSerialTransaction } from './serial-transaction';

export interface ReservationFilter {
  userId?: string;
  partnerId?: string;
  status?: ReservationStatus;
  kind?: ReservationKind;
  listingId?: string;
  code?: string;
  from?: string;
  to?: string;
}

@Injectable()
export class ReservationsRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return runSerialTransaction(this.dataSource, work);
  }

  get manager(): EntityManager {
    return this.dataSource.manager;
  }

  findByIdempotencyKey(userId: string, idempotencyKey: string, manager: EntityManager): Promise<Reservation | null> {
    return manager.getRepository(Reservation).findOne({ where: { userId, idempotencyKey } });
  }

  codeExists(code: string, manager: EntityManager): Promise<boolean> {
    return manager.getRepository(Reservation).exists({ where: { code } });
  }

  findUnit(unitId: string, manager: EntityManager = this.dataSource.manager): Promise<AccommodationUnit | null> {
    return manager
      .getRepository(AccommodationUnit)
      .createQueryBuilder('unit')
      .innerJoinAndSelect('unit.accommodation', 'accommodation')
      .where('unit.id = :unitId', { unitId })
      .withDeleted()
      .getOne();
  }

  listNights(unitId: string, checkIn: string, checkOut: string, manager: EntityManager = this.dataSource.manager) {
    return manager
      .getRepository(Availability)
      .createQueryBuilder('availability')
      .where('availability.unitId = :unitId', { unitId })
      .andWhere('availability.date >= :checkIn AND availability.date < :checkOut', { checkIn, checkOut })
      .orderBy('availability.date', 'ASC')
      .getMany();
  }

  async reserveNights(unitId: string, checkIn: string, checkOut: string, quantity: number, manager: EntityManager) {
    const result = await manager
      .createQueryBuilder()
      .update(Availability)
      .set({ reservedUnits: () => 'reserved_units + :quantity' })
      .where('unit_id = :unitId AND date >= :checkIn AND date < :checkOut', { unitId, checkIn, checkOut })
      .andWhere('closed = 0 AND reserved_units + :quantity <= total_units')
      .setParameter('quantity', quantity)
      .execute();
    return result.affected ?? 0;
  }

  async releaseNights(unitId: string, checkIn: string, checkOut: string, quantity: number, manager: EntityManager) {
    const result = await manager
      .createQueryBuilder()
      .update(Availability)
      .set({ reservedUnits: () => 'MAX(reserved_units - :quantity, 0)' })
      .where('unit_id = :unitId AND date >= :checkIn AND date < :checkOut', { unitId, checkIn, checkOut })
      .setParameter('quantity', quantity)
      .execute();
    return result.affected ?? 0;
  }

  findSession(sessionId: string, manager: EntityManager = this.dataSource.manager): Promise<ExperienceSession | null> {
    return manager
      .getRepository(ExperienceSession)
      .createQueryBuilder('session')
      .innerJoinAndSelect('session.experience', 'experience')
      .where('session.id = :sessionId', { sessionId })
      .withDeleted()
      .getOne();
  }

  async reserveSeats(sessionId: string, quantity: number, now: Date, manager: EntityManager) {
    const result = await manager
      .createQueryBuilder()
      .update(ExperienceSession)
      .set({ reservedSeats: () => 'reserved_seats + :quantity' })
      .where('id = :sessionId AND status = :open AND starts_at > :now', { sessionId, open: 'open', now })
      .andWhere('reserved_seats + :quantity <= capacity')
      .setParameter('quantity', quantity)
      .execute();
    return result.affected ?? 0;
  }

  async releaseSeats(sessionId: string, quantity: number, manager: EntityManager) {
    const result = await manager
      .createQueryBuilder()
      .update(ExperienceSession)
      .set({ reservedSeats: () => 'MAX(reserved_seats - :quantity, 0)' })
      .where('id = :sessionId', { sessionId })
      .setParameter('quantity', quantity)
      .execute();
    return result.affected ?? 0;
  }

  findCouponByCode(code: string, manager: EntityManager = this.dataSource.manager): Promise<Coupon | null> {
    return manager.getRepository(Coupon).findOne({ where: { code } });
  }

  findCoupon(id: string, manager: EntityManager): Promise<Coupon | null> {
    return manager.getRepository(Coupon).findOne({ where: { id } });
  }

  countUserCouponUses(couponId: string, userId: string, manager: EntityManager = this.dataSource.manager): Promise<number> {
    return manager
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .where('reservation.couponId = :couponId', { couponId })
      .andWhere('reservation.userId = :userId', { userId })
      .andWhere("reservation.status <> 'cancelled'")
      .getCount();
  }

  async incrementCouponUse(couponId: string, manager: EntityManager): Promise<boolean> {
    const result = await manager
      .createQueryBuilder()
      .update(Coupon)
      .set({ usedCount: () => 'used_count + 1' })
      .where('id = :couponId AND (max_uses IS NULL OR used_count < max_uses)', { couponId })
      .execute();
    return (result.affected ?? 0) > 0;
  }

  async releaseCouponUse(couponId: string, manager: EntityManager): Promise<void> {
    await manager
      .createQueryBuilder()
      .update(Coupon)
      .set({ usedCount: () => 'used_count - 1' })
      .where('id = :couponId AND used_count > 0', { couponId })
      .execute();
  }

  saveReservation(reservation: Partial<Reservation>, manager: EntityManager): Promise<Reservation> {
    const repository = manager.getRepository(Reservation);
    return repository.save(repository.create(reservation));
  }

  async replaceItems(reservationId: string, items: Partial<ReservationItem>[], manager: EntityManager): Promise<void> {
    const repository = manager.getRepository(ReservationItem);
    await repository.delete({ reservationId });
    await repository.save(items.map((item) => repository.create({ ...item, reservationId })));
  }

  findByCode(code: string, manager: EntityManager = this.dataSource.manager): Promise<Reservation | null> {
    return this.detailQuery(manager).where('reservation.code = :code', { code }).getOne();
  }

  findById(id: string, manager: EntityManager = this.dataSource.manager): Promise<Reservation | null> {
    return this.detailQuery(manager).where('reservation.id = :id', { id }).getOne();
  }

  findPayments(reservationId: string, manager: EntityManager = this.dataSource.manager): Promise<PaymentTransaction[]> {
    return manager.getRepository(PaymentTransaction).find({
      where: { reservationId },
      order: { processedAt: 'ASC', createdAt: 'ASC' },
    });
  }

  findReceipt(reservationId: string, manager: EntityManager = this.dataSource.manager): Promise<Receipt | null> {
    return manager.getRepository(Receipt).findOne({ where: { reservationId } });
  }

  findReview(reservationId: string, manager: EntityManager = this.dataSource.manager): Promise<Review | null> {
    return manager.getRepository(Review).findOne({ where: { reservationId } });
  }

  async paidCents(reservationId: string, manager: EntityManager = this.dataSource.manager): Promise<number> {
    const row = await manager
      .getRepository(PaymentTransaction)
      .createQueryBuilder('payment')
      .select(
        "COALESCE(SUM(CASE WHEN payment.type = 'charge' AND payment.status = 'approved' THEN payment.amount_cents WHEN payment.type = 'refund' AND payment.status = 'refunded' THEN -payment.amount_cents ELSE 0 END), 0)",
        'paid',
      )
      .where('payment.reservationId = :reservationId', { reservationId })
      .getRawOne<{ paid: number | string }>();
    return Math.max(0, Number(row?.paid ?? 0));
  }

  async lastApprovedMethod(reservationId: string, manager: EntityManager): Promise<string | null> {
    const charge = await manager.getRepository(PaymentTransaction).findOne({
      where: { reservationId, type: 'charge', status: 'approved' },
      order: { processedAt: 'DESC', id: 'DESC' },
    });
    return charge?.method ?? null;
  }

  createPayment(values: Partial<PaymentTransaction>, manager: EntityManager): Promise<PaymentTransaction> {
    const repository = manager.getRepository(PaymentTransaction);
    return repository.save(repository.create(values));
  }

  async coverImage(kind: ReservationKind, listingId: string): Promise<string | null> {
    const entity = kind === 'lodging' ? AccommodationPhoto : ExperiencePhoto;
    const column = kind === 'lodging' ? 'accommodation_id' : 'experience_id';
    const row = await this.dataSource
      .getRepository(entity)
      .createQueryBuilder('photo')
      .select('photo.url', 'url')
      .where(`photo.${column} = :listingId`, { listingId })
      .orderBy('photo.sort_order', 'ASC')
      .limit(1)
      .getRawOne<{ url: string }>();
    return row?.url ?? null;
  }

  findPartnerByUser(userId: string, manager: EntityManager = this.dataSource.manager): Promise<PartnerProfile | null> {
    return manager.getRepository(PartnerProfile).findOne({ where: { userId } });
  }

  list(filter: ReservationFilter, page: number, pageSize: number): Promise<Paginated<Reservation>> {
    const query = this.detailQuery(this.dataSource.manager)
      .orderBy('reservation.createdAt', 'DESC')
      .addOrderBy('reservation.id', 'DESC');
    if (filter.userId) query.andWhere('reservation.userId = :userId', { userId: filter.userId });
    if (filter.partnerId) {
      query.andWhere(
        new Brackets((where) =>
          where
            .where('accommodation.partnerId = :partnerId', { partnerId: filter.partnerId })
            .orWhere('experience.partnerId = :partnerId', { partnerId: filter.partnerId }),
        ),
      );
    }
    if (filter.status) query.andWhere('reservation.status = :status', { status: filter.status });
    if (filter.kind) query.andWhere('reservation.kind = :kind', { kind: filter.kind });
    if (filter.listingId) {
      query.andWhere(
        new Brackets((where) =>
          where
            .where('reservation.accommodationId = :listingId', { listingId: filter.listingId })
            .orWhere('reservation.experienceId = :listingId', { listingId: filter.listingId }),
        ),
      );
    }
    if (filter.code) query.andWhere('reservation.code LIKE :code', { code: `%${filter.code}%` });
    if (filter.from) query.andWhere('reservation.checkIn >= :from', { from: filter.from });
    if (filter.to) query.andWhere('reservation.checkIn <= :to', { to: filter.to });
    return paginate(query, page, pageSize);
  }

  findExpiredIds(now: Date): Promise<string[]> {
    return this.dataSource
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .select('reservation.id', 'id')
      .where('reservation.status = :status AND reservation.expiresAt < :now', { status: 'pending_payment', now })
      .getRawMany<{ id: string }>()
      .then((rows) => rows.map((row) => row.id));
  }

  async findCompletableIds(today: string, now: Date): Promise<string[]> {
    const lodging = await this.dataSource
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .select('reservation.id', 'id')
      .addSelect('reservation.checkOut', 'checkOut')
      .addSelect('accommodation.checkOutTime', 'checkOutTime')
      .innerJoin('reservation.accommodation', 'accommodation')
      .where('reservation.status = :status AND reservation.kind = :kind', { status: 'confirmed', kind: 'lodging' })
      .andWhere('reservation.checkOut <= :today', { today })
      .withDeleted()
      .getRawMany<{ id: string; checkOut: string; checkOutTime: string }>();
    const experience = await this.dataSource
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .select('DISTINCT reservation.id', 'id')
      .innerJoin('reservation.items', 'item')
      .innerJoin('item.session', 'session')
      .where('reservation.status = :status AND reservation.kind = :kind', { status: 'confirmed', kind: 'experience' })
      .andWhere('session.endsAt < :now', { now })
      .getRawMany<{ id: string }>();
    return [
      ...lodging
        .filter((row) => new Date(`${row.checkOut}T${row.checkOutTime}:00-03:00`).getTime() <= now.getTime())
        .map((row) => row.id),
      ...experience.map((row) => row.id),
    ];
  }

  async incrementBookingCount(kind: ReservationKind, listingId: string, manager: EntityManager): Promise<void> {
    await manager
      .createQueryBuilder()
      .update(kind === 'lodging' ? Accommodation : Experience)
      .set({ bookingCount: () => 'booking_count + 1' })
      .where('id = :listingId', { listingId })
      .execute();
  }

  findUser(userId: string, manager: EntityManager): Promise<User | null> {
    return manager.getRepository(User).findOne({ where: { id: userId }, withDeleted: true });
  }

  private detailQuery(manager: EntityManager): SelectQueryBuilder<Reservation> {
    return manager
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .leftJoinAndSelect('reservation.items', 'item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.session', 'session')
      .leftJoinAndSelect('reservation.accommodation', 'accommodation')
      .leftJoinAndSelect('accommodation.partner', 'accommodationPartner')
      .leftJoinAndSelect('accommodation.destination', 'accommodationDestination')
      .leftJoinAndSelect('reservation.experience', 'experience')
      .leftJoinAndSelect('experience.partner', 'experiencePartner')
      .leftJoinAndSelect('experience.destination', 'experienceDestination')
      .leftJoinAndSelect('reservation.user', 'user')
      .leftJoinAndSelect('reservation.coupon', 'coupon')
      .withDeleted();
  }
}
