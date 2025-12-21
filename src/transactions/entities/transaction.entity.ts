import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Account } from '../../accounts/entities/account.entity';
import { User } from '../../users/entities/user.entity';
import { Category } from '../../categories/entities/category.entity';
import { TransactionType } from '../types/transaction-type.enum';
import { Transform } from 'class-transformer';

@Entity()
export class Transaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  @Transform(({ value }) => value / 100, { toPlainOnly: true })
  amount: number;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'text' })
  type: TransactionType;

  @ManyToOne(() => Account, (account) => account.outgoingTransactions)
  sourceAccount: Account;

  @ManyToOne(() => Account, (account) => account.incomingTransactions, {
    nullable: true,
  })
  destinationAccount: Account | null;

  @ManyToOne(() => Category, (category) => category.transactions, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  category: Category;

  @ManyToOne(() => User, (user) => user.transactions)
  user: User;

  @CreateDateColumn()
  createdAt: Date;
}
