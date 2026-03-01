import { IsNumber, Min, IsIn, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export const CASINO_GAMES = ['coin', 'dice', 'slots'] as const;
export type CasinoGameId = (typeof CASINO_GAMES)[number];

export class PlayCasinoDto {
  @IsIn(CASINO_GAMES)
  game: CasinoGameId;

  @IsNumber()
  @Min(1, { message: 'Минимальная ставка — 1 звезда' })
  bet: number;

  /** Для coin: "heads" | "tails". Для dice: "1".."6" (принимаем и число из JSON) */
  @IsOptional()
  @Transform(({ value }) => (value != null && value !== '' ? String(value) : undefined))
  @IsString()
  choice?: string;
}
