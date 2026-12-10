import { userStatuses } from '@viajar/contracts';
import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { enumCheck, nullableDateTimeColumn } from '../../../database/column-types';
import { Role } from '../../auth/entities/role.entity';
import { UserProfile } from './user-profile.entity';

@Entity()
@Check('CHK_user_status', enumCheck('status', userStatuses))
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_user_email', { unique: true })
  @Column({ type: 'varchar', length: 160 })
  email: string;

  @Column({ type: 'varchar', length: 100 })
  passwordHash: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: string;

  @Index('UQ_user_push_topic', { unique: true })
  @Column({ type: 'varchar', length: 60 })
  pushTopic: string;

  @Column(nullableDateTimeColumn)
  lastLoginAt: Date | null;

  @Column(nullableDateTimeColumn)
  emailVerifiedAt: Date | null;

  @ManyToMany(() => Role)
  @JoinTable({
    name: 'user_role',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_code', referencedColumnName: 'code' },
  })
  roles: Role[];

  @OneToOne(() => UserProfile, (profile) => profile.user)
  profile: UserProfile;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
