import { partnerKinds, partnerStatuses } from '@viajar/contracts';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { enumCheck, nullableDateTimeColumn, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_partner_profile_kind', enumCheck('kind', partnerKinds))
@Check('CHK_partner_profile_status', enumCheck('status', partnerStatuses))
@Index('IDX_partner_profile_status', ['status'])
export class PartnerProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_partner_profile_user', { unique: true })
  @Column(uuidColumn)
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 20 })
  kind: string;

  @Column({ type: 'varchar', length: 120 })
  tradeName: string;

  @Column({ type: 'varchar', length: 14 })
  document: string;

  @Column({ type: 'varchar', length: 20 })
  phone: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: string;

  @Column(nullableUuidColumn)
  reviewedBy: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewed_by' })
  reviewer: User | null;

  @Column(nullableDateTimeColumn)
  reviewedAt: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  rejectionReason: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
