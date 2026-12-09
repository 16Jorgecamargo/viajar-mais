import { seasons } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { dateTimeColumn, enumCheck, nullableUuidColumn } from '../../../database/column-types';
import { Coupon } from '../../loyalty/entities/coupon.entity';

@Entity()
@Check('CHK_promotion_season', enumCheck('season', seasons))
@Check('CHK_promotion_period', '"ends_at" > "starts_at"')
@Index('IDX_promotion_active_period', ['active', 'startsAt', 'endsAt'])
export class Promotion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_promotion_title', { unique: true })
  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({ type: 'varchar', length: 300 })
  subtitle: string;

  @Column(nullableUuidColumn)
  couponId: string | null;

  @ManyToOne(() => Coupon, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'coupon_id' })
  coupon: Coupon | null;

  @Column({ type: 'varchar', length: 20 })
  season: string;

  @Column(dateTimeColumn)
  startsAt: Date;

  @Column(dateTimeColumn)
  endsAt: Date;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
