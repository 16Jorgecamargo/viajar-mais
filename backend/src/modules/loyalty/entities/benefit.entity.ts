import { discountTypes } from '@viajar/contracts';
import { Check, Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { enumCheck } from '../../../database/column-types';

@Entity()
@Check('CHK_benefit_discount_type', enumCheck('discount_type', discountTypes))
@Check('CHK_benefit_values', `"cost_points" > 0 AND "discount_value" > 0 AND ("discount_type" <> 'percent' OR "discount_value" <= 100)`)
export class Benefit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_benefit_name', { unique: true })
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 300 })
  description: string;

  @Column({ type: 'integer' })
  costPoints: number;

  @Column({ type: 'varchar', length: 20 })
  discountType: string;

  @Column({ type: 'integer' })
  discountValue: number;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
