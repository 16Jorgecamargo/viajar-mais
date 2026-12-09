import { reviewStatuses } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck, exactlyOneOf, nullableDateTimeColumn, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { Experience } from '../../experiences/entities/experience.entity';
import { Accommodation } from '../../lodging/entities/accommodation.entity';
import { Reservation } from '../../reservations/entities/reservation.entity';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_review_status', enumCheck('status', reviewStatuses))
@Check('CHK_review_rating', '"rating" BETWEEN 1 AND 5')
@Check('CHK_review_target', exactlyOneOf('accommodation_id', 'experience_id'))
@Index('IDX_review_accommodation_status', ['accommodationId', 'status'])
@Index('IDX_review_experience_status', ['experienceId', 'status'])
@Index('IDX_review_user', ['userId'])
export class Review {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_review_reservation', { unique: true })
  @Column(uuidColumn)
  reservationId: string;

  @ManyToOne(() => Reservation, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'reservation_id' })
  reservation: Reservation;

  @Column(uuidColumn)
  userId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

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

  @Column({ type: 'integer' })
  rating: number;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({ type: 'text' })
  comment: string;

  @Column({ type: 'varchar', length: 20, default: 'published' })
  status: string;

  @Column({ type: 'text', nullable: true })
  partnerReply: string | null;

  @Column(nullableDateTimeColumn)
  partnerRepliedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
