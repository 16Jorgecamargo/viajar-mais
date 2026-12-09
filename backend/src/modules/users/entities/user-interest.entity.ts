import { CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { uuidColumn } from '../../../database/column-types';
import { Category } from '../../catalog/entities/category.entity';
import { User } from './user.entity';

@Entity()
@Index('IDX_user_interest_category', ['categoryId'])
export class UserInterest {
  @PrimaryColumn(uuidColumn)
  userId: string;

  @PrimaryColumn(uuidColumn)
  categoryId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Category, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @CreateDateColumn()
  createdAt: Date;
}
