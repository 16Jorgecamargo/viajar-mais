import { reportStatuses } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck, nullableDateTimeColumn, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { User } from '../../users/entities/user.entity';
import { Review } from './review.entity';

@Entity()
@Check('CHK_review_report_status', enumCheck('status', reportStatuses))
@Index('UQ_review_report_reporter', ['reviewId', 'reporterId'], { unique: true })
@Index('IDX_review_report_status', ['status'])
export class ReviewReport {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  reviewId: string;

  @ManyToOne(() => Review, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'review_id' })
  review: Review;

  @Column(uuidColumn)
  reporterId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reporter_id' })
  reporter: User;

  @Column({ type: 'varchar', length: 500 })
  reason: string;

  @Column({ type: 'varchar', length: 20, default: 'open' })
  status: string;

  @Column(nullableUuidColumn)
  resolvedBy: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'resolved_by' })
  resolver: User | null;

  @Column(nullableDateTimeColumn)
  resolvedAt: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  resolutionNote: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
