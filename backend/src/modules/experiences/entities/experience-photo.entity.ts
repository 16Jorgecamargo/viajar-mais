import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { uuidColumn } from '../../../database/column-types';
import { Experience } from './experience.entity';

@Entity()
@Index('IDX_experience_photo_owner', ['experienceId', 'sortOrder'])
export class ExperiencePhoto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  experienceId: string;

  @ManyToOne(() => Experience, (experience) => experience.photos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'experience_id' })
  experience: Experience;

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
