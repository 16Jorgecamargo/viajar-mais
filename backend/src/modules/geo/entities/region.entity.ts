import { Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { Destination } from './destination.entity';

@Entity()
export class Region {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  code: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text' })
  outlinePath: string;

  @Column({ type: 'varchar', length: 9 })
  color: string;

  @Column({ type: 'integer', default: 0 })
  sortOrder: number;

  @OneToMany(() => Destination, (destination) => destination.region)
  destinations: Destination[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
