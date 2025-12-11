import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

import { TransactionType } from '../types/transaction-type.enum';

export class CreateTransactionDto {
  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @IsPositive({ message: 'Amount must be positive' })
  amount: number;

  @IsEnum(TransactionType)
  type: TransactionType;

  @IsNumber()
  sourceAccountId: number;

  @IsOptional()
  @IsNumber()
  destinationAccountId?: number;
}
