import { itineraryItemKinds } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { Experience } from '../../experiences/entities/experience.entity';
import { Accommodation } from '../../lodging/entities/accommodation.entity';
import { Reservation } from '../../reservations/entities/reservation.entity';
import { ItineraryDay } from './itinerary-day.entity';

@Entity()
@Check('CHK_itinerary_item_kind', enumCheck('kind', itineraryItemKinds))
@Check(
  'CHK_itinerary_item_target',
  `("kind" = 'note' AND "accommodation_id" IS NULL AND "experience_id" IS NULL) OR ("kind" = 'accommodation' AND "accommodation_id" IS NOT NULL AND "experience_id" IS NULL) OR ("kind" = 'experience' AND "experience_id" IS NOT NULL AND "accommodation_id" IS NULL)`,
)
@Index('IDX_itinerary_item_day_position', ['dayId', 'position'])
export class ItineraryItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  dayId: string;

  @ManyToOne(() => ItineraryDay, (day) => day.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'day_id' })
  day: ItineraryDay;

  @Column({ type: 'integer', default: 0 })
  position: number;

  @Column({ type: 'varchar', length: 20 })
  kind: string;

  @Column(nullableUuidColumn)
  accommodationId: string | null;

  @ManyToOne(() => Accommodation, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'accommodation_id' })
  accommodation: Accommodation | null;

  @Column(nullableUuidColumn)
  experienceId: string | null;

  @ManyToOne(() => Experience, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'experience_id' })
  experience: Experience | null;

  @Column(nullableUuidColumn)
  reservationId: string | null;

  @ManyToOne(() => Reservation, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reservation_id' })
  reservation: Reservation | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  startTime: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  endTime: string | null;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
