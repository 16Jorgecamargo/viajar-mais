import { articleStatuses } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck, nullableDateTimeColumn, nullableUuidColumn, uuidColumn } from '../../../database/column-types';
import { Destination } from '../../geo/entities/destination.entity';
import { User } from '../../users/entities/user.entity';

@Entity()
@Check('CHK_article_status', enumCheck('status', articleStatuses))
@Index('IDX_article_status_published', ['status', 'publishedAt'])
export class Article {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_article_slug', { unique: true })
  @Column({ type: 'varchar', length: 140 })
  slug: string;

  @Column({ type: 'varchar', length: 160 })
  title: string;

  @Column({ type: 'varchar', length: 300 })
  excerpt: string;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  coverImage: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  coverAlt: string | null;

  @Column(uuidColumn)
  authorId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'author_id' })
  author: User;

  @Column(nullableUuidColumn)
  destinationId: string | null;

  @ManyToOne(() => Destination, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'destination_id' })
  destination: Destination | null;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: string;

  @Column(nullableDateTimeColumn)
  publishedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
