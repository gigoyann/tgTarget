import { IsNumber, Min, IsString, IsOptional } from 'class-validator';

export class WithdrawRequestDto {
  @IsNumber()
  @Min(1)
  amount: number;

  @IsString()
  @IsOptional()
  wallet?: string;
}
