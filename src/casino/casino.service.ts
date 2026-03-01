import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import type { CasinoGameId } from './dto/play-casino.dto';
import { User } from '../users/entities/user.entity';

export interface CasinoPlayResult {
  balance: number;
  win: number;
  bet: number;
  result: string;
  details?: Record<string, unknown>;
}

@Injectable()
export class CasinoService {
  constructor(private readonly usersService: UsersService) {}

  async play(userId: number, game: CasinoGameId, bet: number, choice?: string): Promise<CasinoPlayResult> {
    const user = await this.usersService.findById(userId);
    if (!user) throw new Error('User not found');
    const balance = parseFloat(String(user.balance));
    if (balance < bet) throw new Error('Недостаточно звёзд');

    await this.usersService.deductBalance(userId, bet);

    switch (game) {
      case 'coin':
        return this.playCoin(userId, bet, choice);
      case 'dice':
        return this.playDice(userId, bet, choice);
      case 'slots':
        return this.playSlots(userId, bet);
      default:
        await this.usersService.addBalance(userId, bet);
        throw new Error('Unknown game');
    }
  }

  private async playCoin(userId: number, bet: number, choice?: string): Promise<CasinoPlayResult> {
    const side = Math.random() < 0.5 ? 'heads' : 'tails';
    const win = choice && (choice === 'heads' || choice === 'tails') && choice === side ? bet * 2 : 0;
    if (win > 0) await this.usersService.addBalance(userId, win);
    const updated = await this.usersService.findById(userId);
    return {
      balance: parseFloat(String(updated!.balance)),
      win,
      bet,
      result: side,
      details: { choice: choice || null, won: win > 0 },
    };
  }

  private async playDice(userId: number, bet: number, choice?: string): Promise<CasinoPlayResult> {
    const roll = Math.floor(Math.random() * 6) + 1;
    const parsed = choice != null && choice !== '' ? parseInt(choice, 10) : NaN;
    const chosen = Number.isInteger(parsed) && parsed >= 1 && parsed <= 6 ? parsed : null;
    const win = chosen !== null && chosen === roll ? bet * 6 : 0;
    if (win > 0) await this.usersService.addBalance(userId, win);
    const updated = await this.usersService.findById(userId);
    return {
      balance: parseFloat(String(updated!.balance)),
      win,
      bet,
      result: String(roll),
      details: { dice: [roll], choice: chosen, won: win > 0 },
    };
  }

  private static SLOT_SYMBOLS = ['7', '★', '◆', '●', '▲'];
  /** Множители только при трёх одинаковых: 7→10, ★→8, ◆→5, ●→3, ▲→5. Пары не платят. */
  private static SLOT_MULT: Record<string, number> = {
    '7': 10,
    '★': 8,
    '◆': 5,
    '●': 3,
    '▲': 5,
  };
  private async playSlots(userId: number, bet: number): Promise<CasinoPlayResult> {
    const symbols = CasinoService.SLOT_SYMBOLS;
    const reel = () => symbols[Math.floor(Math.random() * symbols.length)];
    const a = reel();
    const b = reel();
    const c = reel();
    const mult = a === b && b === c ? (CasinoService.SLOT_MULT[a] ?? 0) : 0;
    const win = bet * mult;
    if (win > 0) await this.usersService.addBalance(userId, win);
    const updated = await this.usersService.findById(userId);
    return {
      balance: parseFloat(String(updated!.balance)),
      win,
      bet,
      result: [a, b, c].join(' '),
      details: { reels: [a, b, c], multiplier: mult },
    };
  }
}
