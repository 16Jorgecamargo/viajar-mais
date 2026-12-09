import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { uuidColumn } from '../../../database/column-types';
import { Accommodation } from './accommodation.entity';

@Entity()
@Index('IDX_accommodation_photo_owner', ['accommodationId', 'sortOrder'])
export class AccommodationPhoto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  accommodationId: string;

  @ManyToOne(() => Accommodation, (accommodation) => accommodation.photos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accommodation_id' })
  accommodation: Accommodation;

  @Column({ type: 'varchar', length: 300 })
  url: string;

  @Column({ type: 'varchar', length: 300 })
  alt: string;

  @Column({ type: 'integer', default: 0 })
  sortOrder: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
