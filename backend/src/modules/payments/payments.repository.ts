import { Injectable } from '@nestjs/common';
import { Paginated } from '@viajar/contracts';
import { DataSource } from 'typeorm';
import { paginate } from '../../common/pagination/paginate';
import { PaymentTransaction } from './entities/payment-transaction.entity';

export interface TransactionFilter {
  userId?: string;
  type?: string;
  status?: string;
  method?: string;
  from?: Date;
  until?: Date;
}

@Injectable()
export class PaymentsRepository {
  constructor(private readonly dataSource: DataSource) {}

  list(filter: TransactionFilter, page: number, pageSize: number): Promise<Paginated<PaymentTransaction>> {
    const query = this.dataSource
      .getRepository(PaymentTransaction)
      .createQueryBuilder('payment')
      .innerJoinAndSelect('payment.reservation', 'reservation')
      .innerJoinAndSelect('reservation.user', 'user')
      .withDeleted()
      .orderBy('payment.processedAt', 'DESC')
      .addOrderBy('payment.id', 'DESC');
    if (filter.userId) query.andWhere('reservation.userId = :userId', { userId: filter.userId });
    if (filter.type) query.andWhere('payment.type = :type', { type: filter.type });
    if (filter.status) query.andWhere('payment.status = :status', { status: filter.status });
    if (filter.method) query.andWhere('payment.method = :method', { method: filter.method });
    if (filter.from) query.andWhere('payment.processedAt >= :from', { from: filter.from });
    if (filter.until) query.andWhere('payment.processedAt < :until', { until: filter.until });
    return paginate(query, page, pageSize);
  }
}
