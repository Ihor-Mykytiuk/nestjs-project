import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { TransactionType } from '../../transactions/types/transaction-type.enum';

@Entity()
export class CategoryPreset {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({
    type: 'text',
    default: TransactionType.EXPENSE,
  })
  transactionType: TransactionType;
}