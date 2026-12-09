import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { dateTimeColumn, uuidColumn } from '../../../database/column-types';
import { Reservation } from '../../reservations/entities/reservation.entity';

@Entity()
export class Receipt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_receipt_reservation', { unique: true })
  @Column(uuidColumn)
  reservationId: string;

  @ManyToOne(() => Reservation, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'reservation_id' })
  reservation: Reservation;

  @Index('UQ_receipt_number', { unique: true })
  @Column({ type: 'varchar', length: 30 })
  number: string;

  @Column(dateTimeColumn)
  issuedAt: Date;

  @Column({ type: 'simple-json' })
  snapshot: Record<string, unknown>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
