import { IsNotEmpty, IsNumber, IsOptional, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateBudgetDto {
  @IsNotEmpty()
  @IsNumber()
  @Transform(({ value }) => Math.round(value * 100), { toClassOnly: true })
  amount: number;

  @IsOptional()
  @IsNumber()
  categoryId?: number;

  @IsOptional()
  @IsNumber()
  @Min(2000)
  year?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(12)
  month?: number;
}
