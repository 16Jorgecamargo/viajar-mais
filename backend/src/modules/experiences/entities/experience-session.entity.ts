import { sessionStatuses } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { dateTimeColumn, enumCheck, uuidColumn } from '../../../database/column-types';
import { Experience } from './experience.entity';

@Entity()
@Check('CHK_experience_session_status', enumCheck('status', sessionStatuses))
@Check('CHK_experience_session_seats', '"capacity" > 0 AND "reserved_seats" >= 0 AND "reserved_seats" <= "capacity"')
@Check('CHK_experience_session_period', '"ends_at" > "starts_at"')
@Index('UQ_experience_session_start', ['experienceId', 'startsAt'], { unique: true })
@Index('IDX_experience_session_starts_at', ['startsAt'])
export class ExperienceSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  experienceId: string;

  @ManyToOne(() => Experience, (experience) => experience.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'experience_id' })
  experience: Experience;

  @Column(dateTimeColumn)
  startsAt: Date;

  @Column(dateTimeColumn)
  endsAt: Date;

  @Column({ type: 'integer' })
  capacity: number;

  @Column({ type: 'integer', default: 0 })
  reservedSeats: number;

  @Column({ type: 'integer', nullable: true })
  priceCents: number | null;

  @Column({ type: 'varchar', length: 20, default: 'open' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
