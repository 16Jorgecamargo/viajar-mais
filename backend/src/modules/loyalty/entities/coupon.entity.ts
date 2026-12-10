import { discountTypes } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck, nullableDateTimeColumn, nullableUuidColumn } from '../../../database/column-types';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_coupon_discount_type', enumCheck('discount_type', discountTypes))
@Check(
  'CHK_coupon_values',
  `"discount_value" > 0 AND ("discount_type" <> 'percent' OR "discount_value" <= 100) AND "min_total_cents" >= 0 AND "used_count" >= 0 AND ("max_uses" IS NULL OR "used_count" <= "max_uses") AND ("max_uses_per_user" IS NULL OR "max_uses_per_user" > 0)`,
)
@Index('IDX_coupon_user', ['userId'])
export class Coupon {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_coupon_code', { unique: true })
  @Column({ type: 'varchar', length: 40 })
  code: string;

  @Column({ type: 'varchar', length: 200 })
  description: string;

  @Column({ type: 'varchar', length: 20 })
  discountType: string;

  @Column({ type: 'integer' })
  discountValue: number;

  @Column({ type: 'integer', default: 0 })
  minTotalCents: number;

  @Column(nullableDateTimeColumn)
  validFrom: Date | null;

  @Column(nullableDateTimeColumn)
  validUntil: Date | null;

  @Column({ type: 'integer', nullable: true })
  maxUses: number | null;

  @Column({ type: 'integer', nullable: true })
  maxUsesPerUser: number | null;

  @Column({ type: 'integer', default: 0 })
  usedCount: number;

  @Column(nullableUuidColumn)
  userId: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
