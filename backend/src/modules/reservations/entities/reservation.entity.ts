import { cancellationPolicies, reservationKinds, reservationStatuses } from '@viajar/contracts';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { enumCheck, nullableDateTimeColumn, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { Experience } from '../../experiences/entities/experience.entity';
import { Accommodation } from '../../lodging/entities/accommodation.entity';
import { Coupon } from '../../loyalty/entities/coupon.entity';
import { User } from '../../users/entities/user.entity';
import { ReservationItem } from './reservation-item.entity';

@Entity()
@Check('CHK_reservation_kind', enumCheck('kind', reservationKinds))
@Check('CHK_reservation_status', enumCheck('status', reservationStatuses))
@Check('CHK_reservation_cancellation_policy', enumCheck('cancellation_policy', cancellationPolicies))
@Check(
  'CHK_reservation_target',
  `("kind" = 'lodging' AND "accommodation_id" IS NOT NULL AND "experience_id" IS NULL) OR ("kind" = 'experience' AND "experience_id" IS NOT NULL AND "accommodation_id" IS NULL)`,
)
@Check(
  'CHK_reservation_amounts',
  '"subtotal_cents" >= 0 AND "discount_cents" >= 0 AND "total_cents" >= 0 AND "refund_cents" >= 0 AND "guests" > 0',
)
@Index('UQ_reservation_user_idempotency', ['userId', 'idempotencyKey'], { unique: true })
@Index('IDX_reservation_user_status', ['userId', 'status'])
@Index('IDX_reservation_accommodation_status', ['accommodationId', 'status'])
@Index('IDX_reservation_experience_status', ['experienceId', 'status'])
@Index('IDX_reservation_expires_at', ['expiresAt'])
export class Reservation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_reservation_code', { unique: true })
  @Column({ type: 'varchar', length: 12 })
  code: string;

  @Column(uuidColumn)
  userId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 20 })
  kind: string;

  @Column(nullableUuidColumn)
  accommodationId: string | null;

  @ManyToOne(() => Accommodation, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'accommodation_id' })
  accommodation: Accommodation | null;

  @Column(nullableUuidColumn)
  experienceId: string | null;

  @ManyToOne(() => Experience, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'experience_id' })
  experience: Experience | null;

  @Column({ type: 'varchar', length: 20, default: 'pending_payment' })
  status: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  checkIn: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  checkOut: string | null;

  @Column({ type: 'integer', nullable: true })
  nights: number | null;

  @Column({ type: 'integer' })
  guests: number;

  @Column({ type: 'integer' })
  subtotalCents: number;

  @Column({ type: 'integer', default: 0 })
  discountCents: number;

  @Column({ type: 'integer' })
  totalCents: number;

  @Column(nullableUuidColumn)
  couponId: string | null;

  @ManyToOne(() => Coupon, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'coupon_id' })
  coupon: Coupon | null;

  @Column({ type: 'varchar', length: 20 })
  cancellationPolicy: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  cancellationReason: string | null;

  @Column({ type: 'integer', default: 0 })
  refundCents: number;

  @Column(nullableDateTimeColumn)
  expiresAt: Date | null;

  @Column(nullableDateTimeColumn)
  confirmedAt: Date | null;

  @Column(nullableDateTimeColumn)
  completedAt: Date | null;

  @Column(nullableDateTimeColumn)
  cancelledAt: Date | null;

  @Column({ type: 'varchar', length: 64 })
  idempotencyKey: string;

  @OneToMany(() => ReservationItem, (item) => item.reservation)
  items: ReservationItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
