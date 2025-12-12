import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Category } from '../../categories/entities/category.entity';
import { Transform } from 'class-transformer';

@Entity()
@Index(['user', 'year', 'month'])
export class Budget {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  year: number;

  @Column()
  month: number;

  @Column({ type: 'int' })
  @Transform(({ value }) => value / 100, { toPlainOnly: true })
  amount: number;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'CASCADE' })
  category: Category | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
