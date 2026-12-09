import { itineraryVisibilities } from '@viajar/contracts';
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
import { enumCheck, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { Destination } from '../../geo/entities/destination.entity';
import { User } from '../../users/entities/user.entity';
import { ItineraryDay } from './itinerary-day.entity';

@Entity()
@Check('CHK_travel_itinerary_visibility', enumCheck('visibility', itineraryVisibilities))
@Check('CHK_travel_itinerary_period', '"start_date" IS NULL OR "end_date" IS NULL OR "end_date" >= "start_date"')
@Index('IDX_travel_itinerary_user', ['userId'])
export class TravelItinerary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column(nullableUuidColumn)
  destinationId: string | null;

  @ManyToOne(() => Destination, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'destination_id' })
  destination: Destination | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  startDate: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  endDate: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'varchar', length: 20, default: 'private' })
  visibility: string;

  @Index('UQ_travel_itinerary_slug', { unique: true })
  @Column({ type: 'varchar', length: 140 })
  slug: string;

  @OneToMany(() => ItineraryDay, (day) => day.itinerary)
  days: ItineraryDay[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
