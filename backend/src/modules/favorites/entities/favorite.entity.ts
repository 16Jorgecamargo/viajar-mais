import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { exactlyOneOf, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { Experience } from '../../experiences/entities/experience.entity';
import { Accommodation } from '../../lodging/entities/accommodation.entity';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_favorite_target', exactlyOneOf('accommodation_id', 'experience_id'))
@Index('UQ_favorite_user_accommodation', ['userId', 'accommodationId'], { unique: true })
@Index('UQ_favorite_user_experience', ['userId', 'experienceId'], { unique: true })
export class Favorite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column(nullableUuidColumn)
  accommodationId: string | null;

  @ManyToOne(() => Accommodation, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'accommodation_id' })
  accommodation: Accommodation | null;

  @Column(nullableUuidColumn)
  experienceId: string | null;

  @ManyToOne(() => Experience, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'experience_id' })
  experience: Experience | null;

  @CreateDateColumn()
  createdAt: Date;
}
