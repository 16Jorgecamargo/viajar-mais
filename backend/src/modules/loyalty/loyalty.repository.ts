import { Injectable } from '@nestjs/common';
import { Paginated } from '@viajar/contracts';
import { DataSource, EntityManager } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { runSerialTransaction } from '../reservations/serial-transaction';
import { Benefit } from './entities/benefit.entity';
import { Coupon } from './entities/coupon.entity';
import { LoyaltyAccount } from './entities/loyalty-account.entity';
import { LoyaltyTransaction } from './entities/loyalty-transaction.entity';

export interface CouponFilter {
  active?: boolean;
  code?: string;
}

@Injectable()
export class LoyaltyRepository {
  constructor(private readonly dataSource: DataSource) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return runSerialTransaction(this.dataSource, work);
  }

  async ensureAccount(userId: string, manager: EntityManager = this.dataSource.manager): Promise<LoyaltyAccount> {
    const repository = manager.getRepository(LoyaltyAccount);
    const existing = await repository.findOne({ where: { userId } });
    if (existing) return existing;
    await repository.insert({ userId, balance: 0, lifetimePoints: 0, tier: 'semente' });
    return (await repository.findOne({ where: { userId } })) as LoyaltyAccount;
  }

  findAccount(userId: string): Promise<LoyaltyAccount | null> {
    return this.dataSource.getRepository(LoyaltyAccount).findOne({ where: { userId } });
  }

  saveAccount(account: LoyaltyAccount, manager: EntityManager): Promise<LoyaltyAccount> {
    return manager.getRepository(LoyaltyAccount).save(account);
  }

  findReservationTransaction(
    reservationId: string,
    type: 'earn' | 'reverse',
    manager: EntityManager,
  ): Promise<LoyaltyTransaction | null> {
    return manager.getRepository(LoyaltyTransaction).findOne({ where: { reservationId, type } });
  }

  async createTransaction(values: Partial<LoyaltyTransaction>, manager: EntityManager): Promise<LoyaltyTransaction> {
    const repository = manager.getRepository(LoyaltyTransaction);
    const saved = await repository.save(repository.create(values));
    return (await this.findTransaction(saved.id, manager)) as LoyaltyTransaction;
  }

  findTransaction(id: string, manager: EntityManager = this.dataSource.manager): Promise<LoyaltyTransaction | null> {
    return manager.getRepository(LoyaltyTransaction).findOne({
      where: { id },
      relations: { reservation: true, benefit: true, coupon: true },
    });
  }

  listTransactions(
    userId: string,
    type: string | undefined,
    page: number,
    pageSize: number,
  ): Promise<Paginated<LoyaltyTransaction>> {
    const query = this.dataSource
      .getRepository(LoyaltyTransaction)
      .createQueryBuilder('entry')
      .leftJoinAndSelect('entry.reservation', 'reservation')
      .leftJoinAndSelect('entry.benefit', 'benefit')
      .leftJoinAndSelect('entry.coupon', 'coupon')
      .where('entry.accountId = :userId', { userId })
      .orderBy('entry.createdAt', 'DESC')
      .addOrderBy('entry.id', 'DESC');
    if (type) query.andWhere('entry.type = :type', { type });
    return paginate(query, page, pageSize);
  }

  findBenefit(id: string, manager: EntityManager = this.dataSource.manager): Promise<Benefit | null> {
    return manager.getRepository(Benefit).findOne({ where: { id } });
  }

  listActiveBenefits(): Promise<Benefit[]> {
    return this.dataSource.getRepository(Benefit).find({ where: { active: true }, order: { costPoints: 'ASC', name: 'ASC' } });
  }

  listBenefits(active: boolean | undefined, page: number, pageSize: number): Promise<Paginated<Benefit>> {
    const query = this.dataSource
      .getRepository(Benefit)
      .createQueryBuilder('benefit')
      .orderBy('benefit.costPoints', 'ASC')
      .addOrderBy('benefit.name', 'ASC');
    if (active !== undefined) query.where('benefit.active = :active', { active: active ? 1 : 0 });
    return paginate(query, page, pageSize);
  }

  saveBenefit(values: Partial<Benefit>, manager: EntityManager = this.dataSource.manager): Promise<Benefit> {
    const repository = manager.getRepository(Benefit);
    return repository.save(repository.create(values));
  }

  benefitNameTaken(name: string, exceptId?: string): Promise<boolean> {
    const query = this.dataSource.getRepository(Benefit).createQueryBuilder('benefit').where('benefit.name = :name', { name });
    if (exceptId) query.andWhere('benefit.id <> :exceptId', { exceptId });
    return query.getExists();
  }

  findCoupon(id: string, manager: EntityManager = this.dataSource.manager): Promise<Coupon | null> {
    return manager.getRepository(Coupon).findOne({ where: { id } });
  }

  findCouponByCode(code: string, manager: EntityManager = this.dataSource.manager): Promise<Coupon | null> {
    return manager.getRepository(Coupon).findOne({ where: { code } });
  }

  couponCodeTaken(code: string, exceptId?: string, manager: EntityManager = this.dataSource.manager): Promise<boolean> {
    const query = manager.getRepository(Coupon).createQueryBuilder('coupon').where('coupon.code = :code', { code });
    if (exceptId) query.andWhere('coupon.id <> :exceptId', { exceptId });
    return query.getExists();
  }

  saveCoupon(values: Partial<Coupon>, manager: EntityManager = this.dataSource.manager): Promise<Coupon> {
    const repository = manager.getRepository(Coupon);
    return repository.save(repository.create(values));
  }

  listCoupons(filter: CouponFilter, page: number, pageSize: number): Promise<Paginated<Coupon>> {
    const query = this.dataSource
      .getRepository(Coupon)
      .createQueryBuilder('coupon')
      .orderBy('coupon.createdAt', 'DESC')
      .addOrderBy('coupon.id', 'DESC');
    if (filter.active !== undefined) query.andWhere('coupon.active = :active', { active: filter.active ? 1 : 0 });
    if (filter.code) query.andWhere('coupon.code LIKE :code', { code: `%${filter.code}%` });
    return paginate(query, page, pageSize);
  }

  listUserCoupons(userId: string): Promise<Coupon[]> {
    return this.dataSource.getRepository(Coupon).find({ where: { userId }, order: { createdAt: 'DESC', id: 'DESC' } });
  }
}
