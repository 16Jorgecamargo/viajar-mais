import { loyaltyTiers } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck, nullableDateTimeColumn, uuidColumn } from '../../../database/column-types';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_loyalty_account_tier', enumCheck('tier', loyaltyTiers))
@Check('CHK_loyalty_account_points', '"balance" >= 0 AND "lifetime_points" >= 0')
export class LoyaltyAccount {
  @PrimaryColumn(uuidColumn)
  userId: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'integer', default: 0 })
  balance: number;

  @Column({ type: 'integer', default: 0 })
  lifetimePoints: number;

  @Column({ type: 'varchar', length: 20, default: 'semente' })
  tier: string;

  @Column(nullableDateTimeColumn)
  pointsExpireAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
