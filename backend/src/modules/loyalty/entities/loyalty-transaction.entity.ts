import { loyaltyTransactionTypes } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { Reservation } from '../../reservations/entities/reservation.entity';
import { Benefit } from './benefit.entity';
import { Coupon } from './coupon.entity';
import { LoyaltyAccount } from './loyalty-account.entity';

@Entity()
@Check('CHK_loyalty_transaction_type', enumCheck('type', loyaltyTransactionTypes))
@Check('CHK_loyalty_transaction_points', '"points" > 0')
@Index('IDX_loyalty_transaction_account', ['accountId', 'createdAt'])
@Index('UQ_loyalty_transaction_reservation_type', ['reservationId', 'type'], { unique: true })
export class LoyaltyTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  accountId: string;

  @ManyToOne(() => LoyaltyAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'account_id', referencedColumnName: 'userId' })
  account: LoyaltyAccount;

  @Column({ type: 'varchar', length: 20 })
  type: string;

  @Column({ type: 'integer' })
  points: number;

  @Column(nullableUuidColumn)
  reservationId: string | null;

  @ManyToOne(() => Reservation, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reservation_id' })
  reservation: Reservation | null;

  @Column(nullableUuidColumn)
  benefitId: string | null;

  @ManyToOne(() => Benefit, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'benefit_id' })
  benefit: Benefit | null;

  @Column(nullableUuidColumn)
  couponId: string | null;

  @ManyToOne(() => Coupon, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'coupon_id' })
  coupon: Coupon | null;

  @Column({ type: 'varchar', length: 200 })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
