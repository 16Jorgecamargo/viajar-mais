import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { stayDateColumn, uuidColumn } from '../../../database/column-types';
import { AccommodationUnit } from './accommodation-unit.entity';

@Entity()
@Index('UQ_availability_unit_date', ['unitId', 'date'], { unique: true })
@Index('IDX_availability_date', ['date'])
@Check('CHK_availability_units', '"reserved_units" >= 0 AND "total_units" >= 0 AND "reserved_units" <= "total_units"')
@Check('CHK_availability_price', '"price_cents" IS NULL OR "price_cents" >= 0')
export class Availability {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  unitId: string;

  @ManyToOne(() => AccommodationUnit, (unit) => unit.availability, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'unit_id' })
  unit: AccommodationUnit;

  @Column(stayDateColumn)
  date: string;

  @Column({ type: 'integer' })
  totalUnits: number;

  @Column({ type: 'integer', default: 0 })
  reservedUnits: number;

  @Column({ type: 'integer', nullable: true })
  priceCents: number | null;

  @Column({ type: 'boolean', default: false })
  closed: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
