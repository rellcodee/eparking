import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreatePaymentDto {
  @IsString()
  @IsNotEmpty()
  id_parkir: string;
}

export class PayCashDto extends CreatePaymentDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  uang_diterima?: number;
}
