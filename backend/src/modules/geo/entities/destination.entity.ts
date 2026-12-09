import { destinationStatuses } from '@viajar/contracts';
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
import { enumCheck, nullableUuidColumn } from '../../../database/column-types';
import { Category } from '../../catalog/entities/category.entity';
import { DestinationPhoto } from './destination-photo.entity';
import { PointOfInterest } from './point-of-interest.entity';
import { Region } from './region.entity';

@Entity()
@Check('CHK_destination_status', enumCheck('status', destinationStatuses))
@Index('IDX_destination_region', ['regionCode'])
@Index('IDX_destination_featured', ['isFeatured'])
@Index('IDX_destination_status', ['status'])
export class Destination {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_destination_slug', { unique: true })
  @Column({ type: 'varchar', length: 120 })
  slug: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 120 })
  municipality: string;

  @Column({ type: 'varchar', length: 2, default: 'PR' })
  state: string;

  @Column({ type: 'varchar', length: 40 })
  regionCode: string;

  @ManyToOne(() => Region, (region) => region.destinations, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'region_code' })
  region: Region;

  @Column(nullableUuidColumn)
  categoryId: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: Category | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  summary: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'text', nullable: true })
  travelTips: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  bestSeason: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  coverImage: string | null;

  @Column({ type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ type: 'real', nullable: true })
  mapX: number | null;

  @Column({ type: 'real', nullable: true })
  mapY: number | null;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: string;

  @OneToMany(() => DestinationPhoto, (photo) => photo.destination)
  photos: DestinationPhoto[];

  @OneToMany(() => PointOfInterest, (point) => point.destination)
  pointsOfInterest: PointOfInterest[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
