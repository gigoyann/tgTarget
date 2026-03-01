import { IsString, IsNumber, IsOptional, IsBoolean, Min } from 'class-validator';

export class CreateGiftDto {
  @IsString()
  name: string;

  @IsNumber()
  @Min(1)
  priceStars: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  imageUrl?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsNumber()
  @IsOptional()
  sortOrder?: number;
}
