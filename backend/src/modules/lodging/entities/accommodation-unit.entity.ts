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
import { uuidColumn } from '../../../database/column-types';
import { Accommodation } from './accommodation.entity';
import { Availability } from './availability.entity';

@Entity()
@Check('CHK_accommodation_unit_capacity', '"capacity" > 0 AND "quantity" > 0 AND "base_price_cents" >= 0')
@Index('IDX_accommodation_unit_accommodation', ['accommodationId'])
@Index('UQ_accommodation_unit_name', ['accommodationId', 'name'], { unique: true })
export class AccommodationUnit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  accommodationId: string;

  @ManyToOne(() => Accommodation, (accommodation) => accommodation.units, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accommodation_id' })
  accommodation: Accommodation;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'integer' })
  capacity: number;

  @Column({ type: 'varchar', length: 160, nullable: true })
  bedSetup: string | null;

  @Column({ type: 'integer' })
  basePriceCents: number;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @OneToMany(() => Availability, (availability) => availability.unit)
  availability: Availability[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
