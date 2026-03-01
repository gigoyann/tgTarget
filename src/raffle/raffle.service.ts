import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository } from 'typeorm';
import { Raffle, RaffleParticipant } from './entities/raffle.entity';
import { UsersService } from '../users/users.service';
import { TelegramService } from '../telegram/telegram.service';

const RAFFLE_SIZE = 100;
const RAFFLE_MESSAGE =
  '🎉 Поздравляем! Вы попали в список участников ежедневного розыгрыша. ' +
  'Итоги будут подведены в приложении. Заходите в раздел «Розыгрыши» и следите за результатами!';

function displayName(username: string | null, firstName: string | null): string {
  if (username) return `@${username}`;
  if (firstName && firstName.trim()) return firstName.trim();
  return 'Участник';
}

@Injectable()
export class RaffleService {
  constructor(
    @InjectRepository(Raffle)
    private readonly raffleRepo: Repository<Raffle>,
    private readonly usersService: UsersService,
    private readonly telegramService: TelegramService,
  ) {}

  /** Ежедневно в 22:00 по Москве. */
  @Cron('0 22 * * *', { timeZone: 'Europe/Moscow' })
  async runDailyDraw(): Promise<void> {
    const users = await this.usersService.getRandomUsers(RAFFLE_SIZE);
    if (users.length === 0) return;

    const drawAt = new Date();
    const participants: RaffleParticipant[] = users.map((u) => ({
      telegramId: u.telegramId,
      displayName: displayName(u.username, u.firstName),
    }));

    const raffle = this.raffleRepo.create({
      drawAt,
      participants,
    });
    await this.raffleRepo.save(raffle);

    for (const p of participants) {
      await this.telegramService.sendMessage(p.telegramId, RAFFLE_MESSAGE);
    }
  }

  /** Последний проведённый розыгрыш (для страницы рулетки). */
  async getLatest(): Promise<Raffle | null> {
    const [raffle] = await this.raffleRepo.find({
      order: { drawAt: 'DESC' },
      take: 1,
    });
    return raffle ?? null;
  }

  /** Тестовый розыгрыш: создаёт запись с фейковыми участниками, без отправки в Telegram. */
  async runTestDraw(): Promise<Raffle> {
    const testParticipants: RaffleParticipant[] = [
      { telegramId: '0', displayName: '@test_user_1' },
      { telegramId: '0', displayName: 'Алексей' },
      { telegramId: '0', displayName: '@winner_bot' },
      { telegramId: '0', displayName: 'Мария' },
      { telegramId: '0', displayName: '@lucky_user' },
      { telegramId: '0', displayName: 'Участник' },
    ];
    const raffle = this.raffleRepo.create({
      drawAt: new Date(),
      participants: testParticipants,
    });
    return this.raffleRepo.save(raffle);
  }
}
