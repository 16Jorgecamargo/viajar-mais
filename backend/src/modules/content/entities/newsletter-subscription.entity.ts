import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { nullableDateTimeColumn } from '../../../database/column-types';

@Entity()
export class NewsletterSubscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_newsletter_subscription_email', { unique: true })
  @Column({ type: 'varchar', length: 160 })
  email: string;

  @Column(nullableDateTimeColumn)
  confirmedAt: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  confirmTokenHash: string | null;

  @Column(nullableDateTimeColumn)
  unsubscribedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
