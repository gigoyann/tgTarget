import { IsInt, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class PurchaseGiftDto {
  @Type(() => Number)
  @IsInt()
  giftId: number;

  /** Telegram ID получателя (если не указан — подарок себе) */
  @IsString()
  @IsOptional()
  recipientTelegramId?: string;
}
