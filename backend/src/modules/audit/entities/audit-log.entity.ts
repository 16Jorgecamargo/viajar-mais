import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { nullableUuidColumn } from '../../../database/column-types';
import { User } from '../../users/entities/user.entity';

@Entity()
@Index('IDX_audit_log_entity', ['entity', 'entityId'])
@Index('IDX_audit_log_created_at', ['createdAt'])
@Index('IDX_audit_log_actor', ['actorId'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column(nullableUuidColumn)
  actorId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'actor_id' })
  actor: User | null;

  @Column({ type: 'varchar', length: 80 })
  action: string;

  @Column({ type: 'varchar', length: 60 })
  entity: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  entityId: string | null;

  @Column({ type: 'simple-json', nullable: true })
  payload: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  ip: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
