import { cancellationPolicies, listingStatuses } from '@viajar/contracts';
import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { enumCheck, uuidColumn } from '../../../database/column-types';
import { Amenity } from '../../catalog/entities/amenity.entity';
import { Category } from '../../catalog/entities/category.entity';
import { Destination } from '../../geo/entities/destination.entity';
import { PartnerProfile } from '../../partners/entities/partner-profile.entity';
import { AccommodationPhoto } from './accommodation-photo.entity';
import { AccommodationUnit } from './accommodation-unit.entity';

@Entity()
@Check('CHK_accommodation_status', enumCheck('status', listingStatuses))
@Check('CHK_accommodation_cancellation_policy', enumCheck('cancellation_policy', cancellationPolicies))
@Check('CHK_accommodation_rating', '"rating_avg" >= 0 AND "rating_avg" <= 5 AND "rating_count" >= 0')
@Index('IDX_accommodation_status_destination', ['status', 'destinationId'])
@Index('IDX_accommodation_partner', ['partnerId'])
@Index('IDX_accommodation_min_price', ['minPriceCents'])
@Index('IDX_accommodation_rating', ['ratingAvg'])
@Index('IDX_accommodation_category', ['categoryId'])
export class Accommodation {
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

  @Index('UQ_accommodation_slug', { unique: true })
  @Column({ type: 'varchar', length: 120 })
  slug: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 300 })
  summary: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 200 })
  address: string;

  @Column({ type: 'text', nullable: true })
  houseRules: string | null;

  @Column({ type: 'varchar', length: 5, default: '14:00' })
  checkInTime: string;

  @Column({ type: 'varchar', length: 5, default: '11:00' })
  checkOutTime: string;

  @Column({ type: 'varchar', length: 20, default: 'moderate' })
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

  @Column({ type: 'integer', nullable: true })
  minPriceCents: number | null;

  @ManyToMany(() => Amenity)
  @JoinTable({
    name: 'accommodation_amenity',
    joinColumn: { name: 'accommodation_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'amenity_id', referencedColumnName: 'id' },
  })
  amenities: Amenity[];

  @OneToMany(() => AccommodationPhoto, (photo) => photo.accommodation)
  photos: AccommodationPhoto[];

  @OneToMany(() => AccommodationUnit, (unit) => unit.accommodation)
  units: AccommodationUnit[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
