import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { uuidColumn } from '../../../database/column-types';
import { Destination } from './destination.entity';

@Entity()
@Index('UQ_point_of_interest_destination_name', ['destinationId', 'name'], { unique: true })
export class PointOfInterest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  destinationId: string;

  @ManyToOne(() => Destination, (destination) => destination.pointsOfInterest, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'destination_id' })
  destination: Destination;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 40 })
  kind: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
