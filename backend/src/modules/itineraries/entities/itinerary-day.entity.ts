import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { uuidColumn } from '../../../database/column-types';
import { ItineraryItem } from './itinerary-item.entity';
import { TravelItinerary } from './travel-itinerary.entity';

@Entity()
@Check('CHK_itinerary_day_number', '"day_number" > 0')
@Index('UQ_itinerary_day_number', ['itineraryId', 'dayNumber'], { unique: true })
export class ItineraryDay {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  itineraryId: string;

  @ManyToOne(() => TravelItinerary, (itinerary) => itinerary.days, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'itinerary_id' })
  itinerary: TravelItinerary;

  @Column({ type: 'integer' })
  dayNumber: number;

  @Column({ type: 'varchar', length: 10, nullable: true })
  date: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  title: string | null;

  @OneToMany(() => ItineraryItem, (item) => item.day)
  items: ItineraryItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
