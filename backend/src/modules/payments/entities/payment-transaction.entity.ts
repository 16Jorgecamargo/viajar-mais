import { cardBrands, paymentMethods, paymentStatuses, paymentTypes } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { dateTimeColumn, enumCheck, uuidColumn } from '../../../database/column-types';
import { Reservation } from '../../reservations/entities/reservation.entity';

@Entity()
@Check('CHK_payment_transaction_type', enumCheck('type', paymentTypes))
@Check('CHK_payment_transaction_method', enumCheck('method', paymentMethods))
@Check('CHK_payment_transaction_status', enumCheck('status', paymentStatuses))
@Check('CHK_payment_transaction_card_brand', `"card_brand" IS NULL OR ${enumCheck('card_brand', cardBrands)}`)
@Check('CHK_payment_transaction_amount', '"amount_cents" >= 0')
@Index('IDX_payment_transaction_reservation', ['reservationId'])
export class PaymentTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  reservationId: string;

  @ManyToOne(() => Reservation, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'reservation_id' })
  reservation: Reservation;

  @Column({ type: 'varchar', length: 20 })
  type: string;

  @Column({ type: 'varchar', length: 20 })
  method: string;

  @Column({ type: 'varchar', length: 20 })
  status: string;

  @Column({ type: 'integer' })
  amountCents: number;

  @Index('UQ_payment_transaction_reference', { unique: true })
  @Column({ type: 'varchar', length: 40 })
  reference: string;

  @Column({ type: 'varchar', length: 4, nullable: true })
  cardLastDigits: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  cardBrand: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  failureReason: string | null;

  @Column(dateTimeColumn)
  processedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
