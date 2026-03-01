import { Controller, Get, Post } from '@nestjs/common';
import { RaffleService } from './raffle.service';

@Controller('raffle')
export class RaffleController {
  constructor(private readonly raffleService: RaffleService) {}

  /** Список участников последнего розыгрыша (для рулетки на фронте). Публичный. */
  @Get('latest')
  async getLatest() {
    const raffle = await this.raffleService.getLatest();
    if (!raffle)
      return { drawAt: null, participants: [] };
    return {
      drawAt: raffle.drawAt,
      participants: raffle.participants.map((p) => ({
        displayName: p.displayName,
      })),
    };
  }

  /** Запустить тестовый розыгрыш (фейковые участники, без Telegram). Для проверки рулетки. */
  @Post('test-draw')
  async runTestDraw() {
    const raffle = await this.raffleService.runTestDraw();
    return {
      id: raffle.id,
      drawAt: raffle.drawAt,
      participantsCount: raffle.participants.length,
      message: 'Тестовый розыгрыш создан. Проверьте GET /raffle/latest',
    };
  }
}
