import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

import { TransactionType } from '../../transactions/types/transaction-type.enum';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsEnum(TransactionType)
  @IsOptional()
  transactionType?: TransactionType;
}