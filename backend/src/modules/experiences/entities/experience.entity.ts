import { cancellationPolicies, listingStatuses } from '@viajar/contracts';
import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { enumCheck, uuidColumn } from '../../../database/column-types';
import { Category } from '../../catalog/entities/category.entity';
import { Destination } from '../../geo/entities/destination.entity';
import { PartnerProfile } from '../../partners/entities/partner-profile.entity';
import { ExperiencePhoto } from './experience-photo.entity';
import { ExperienceSession } from './experience-session.entity';

@Entity()
@Check('CHK_experience_status', enumCheck('status', listingStatuses))
@Check('CHK_experience_cancellation_policy', enumCheck('cancellation_policy', cancellationPolicies))
@Check(
  'CHK_experience_numbers',
  '"duration_minutes" > 0 AND "price_per_person_cents" >= 0 AND "max_capacity" > 0 AND "min_age" >= 0',
)
@Check('CHK_experience_rating', '"rating_avg" >= 0 AND "rating_avg" <= 5 AND "rating_count" >= 0')
@Index('IDX_experience_status_destination', ['status', 'destinationId'])
@Index('IDX_experience_partner', ['partnerId'])
@Index('IDX_experience_price', ['pricePerPersonCents'])
@Index('IDX_experience_rating', ['ratingAvg'])
@Index('IDX_experience_category', ['categoryId'])
export class Experience {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  partnerId: string;

  @ManyToOne(() => PartnerProfile, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'partner_id' })
  partner: PartnerProfile;

  @Column(uuidColumn)
  destinationId: string;

  @ManyToOne(() => Destination, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'destination_id' })
  destination: Destination;

  @Column(uuidColumn)
  categoryId: string;

  @ManyToOne(() => Category, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @Index('UQ_experience_slug', { unique: true })
  @Column({ type: 'varchar', length: 120 })
  slug: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 300 })
  summary: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 200 })
  meetingPoint: string;

  @Column({ type: 'integer' })
  durationMinutes: number;

  @Column({ type: 'integer' })
  pricePerPersonCents: number;

  @Column({ type: 'integer' })
  maxCapacity: number;

  @Column({ type: 'integer', default: 0 })
  minAge: number;

  @Column({ type: 'text', nullable: true })
  included: string | null;

  @Column({ type: 'varchar', length: 20, default: 'flexible' })
  cancellationPolicy: string;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  rejectionReason: string | null;

  @Column({ type: 'real', default: 0 })
  ratingAvg: number;

  @Column({ type: 'integer', default: 0 })
  ratingCount: number;

  @Column({ type: 'integer', default: 0 })
  bookingCount: number;

  @OneToMany(() => ExperiencePhoto, (photo) => photo.experience)
  photos: ExperiencePhoto[];

  @OneToMany(() => ExperienceSession, (session) => session.experience)
  sessions: ExperienceSession[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
