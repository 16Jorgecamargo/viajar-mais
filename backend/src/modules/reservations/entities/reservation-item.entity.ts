import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { exactlyOneOf, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { ExperienceSession } from '../../experiences/entities/experience-session.entity';
import { AccommodationUnit } from '../../lodging/entities/accommodation-unit.entity';
import { Reservation } from './reservation.entity';

@Entity()
@Check('CHK_reservation_item_target', exactlyOneOf('unit_id', 'session_id'))
@Check('CHK_reservation_item_amounts', '"quantity" > 0 AND "unit_price_cents" >= 0 AND "line_total_cents" >= 0')
@Index('IDX_reservation_item_reservation', ['reservationId'])
@Index('IDX_reservation_item_unit', ['unitId'])
@Index('IDX_reservation_item_session', ['sessionId'])
export class ReservationItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  reservationId: string;

  @ManyToOne(() => Reservation, (reservation) => reservation.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reservation_id' })
  reservation: Reservation;

  @Column(nullableUuidColumn)
  unitId: string | null;

  @ManyToOne(() => AccommodationUnit, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'unit_id' })
  unit: AccommodationUnit | null;

  @Column(nullableUuidColumn)
  sessionId: string | null;

  @ManyToOne(() => ExperienceSession, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'session_id' })
  session: ExperienceSession | null;

  @Column({ type: 'varchar', length: 160 })
  label: string;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ type: 'integer' })
  unitPriceCents: number;

  @Column({ type: 'integer', nullable: true })
  nights: number | null;

  @Column({ type: 'integer' })
  lineTotalCents: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
