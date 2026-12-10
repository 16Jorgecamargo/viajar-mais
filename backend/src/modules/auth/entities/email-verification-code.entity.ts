import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { dateTimeColumn, nullableDateTimeColumn, uuidColumn } from '../../../database/column-types';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_email_verification_code_attempts', '"attempts" >= 0')
@Index('IDX_email_verification_code_user', ['userId', 'createdAt'])
export class EmailVerificationCode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 64 })
  codeHash: string;

  @Column(dateTimeColumn)
  expiresAt: Date;

  @Column({ type: 'integer', default: 0 })
  attempts: number;

  @Column(nullableDateTimeColumn)
  consumedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
