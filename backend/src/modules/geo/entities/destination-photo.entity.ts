import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { uuidColumn } from '../../../database/column-types';
import { Destination } from './destination.entity';

@Entity()
@Index('IDX_destination_photo_owner', ['destinationId', 'sortOrder'])
export class DestinationPhoto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  destinationId: string;

  @ManyToOne(() => Destination, (destination) => destination.photos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'destination_id' })
  destination: Destination;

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
