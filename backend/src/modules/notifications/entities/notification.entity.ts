import { notificationTypes } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { enumCheck, nullableDateTimeColumn, uuidColumn } from '../../../database/column-types';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_notification_type', enumCheck('type', notificationTypes))
@Index('IDX_notification_user_read', ['userId', 'readAt'])
@Index('IDX_notification_user_created', ['userId', 'createdAt'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 40 })
  type: string;

  @Column({ type: 'varchar', length: 160 })
  title: string;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  link: string | null;

  @Column(nullableDateTimeColumn)
  readAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
