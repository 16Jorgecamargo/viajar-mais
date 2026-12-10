import { cardBrands } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck, uuidColumn } from '../../../database/column-types';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_saved_card_brand', enumCheck('brand', cardBrands))
@Check('CHK_saved_card_expiry', '"exp_month" BETWEEN 1 AND 12 AND "exp_year" BETWEEN 2000 AND 2100')
@Index('IDX_saved_card_user', ['userId'])
@Index('UQ_saved_card_fingerprint', ['userId', 'fingerprint'], { unique: true })
export class SavedCard {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(uuidColumn)
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 20 })
  brand: string;

  @Column({ type: 'varchar', length: 4 })
  lastDigits: string;

  @Column({ type: 'varchar', length: 80 })
  holder: string;

  @Column({ type: 'integer' })
  expMonth: number;

  @Column({ type: 'integer' })
  expYear: number;

  @Column({ type: 'varchar', length: 40, nullable: true })
  nickname: string | null;

  @Column({ type: 'varchar', length: 64 })
  fingerprint: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
