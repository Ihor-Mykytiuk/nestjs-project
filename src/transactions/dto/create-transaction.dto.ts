import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

import { TransactionType } from '../types/transaction-type.enum';
import { Transform } from 'class-transformer';

export class CreateTransactionDto {
  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @IsPositive({ message: 'Amount must be positive' })
  @Transform(({ value }) => Math.round(value * 100), { toClassOnly: true })
  amount: number;

  @IsEnum(TransactionType)
  type: TransactionType;

  @IsNumber()
  sourceAccountId: number;

  @IsOptional()
  @IsNumber()
  destinationAccountId?: number;

  @IsOptional()
  @IsNumber()
  categoryId?: number;
}
