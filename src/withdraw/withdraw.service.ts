import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { TelegramService } from '../telegram/telegram.service';
import { ConfigService } from '@nestjs/config';
import { WithdrawRequest } from './entities/withdraw.entity';
import { WithdrawRequestDto } from './dto/withdraw-request.dto';

const MIN_WITHDRAW = 100;

@Injectable()
export class WithdrawService {
  constructor(
    @InjectRepository(WithdrawRequest)
    private readonly withdrawRepo: Repository<WithdrawRequest>,
    private readonly usersService: UsersService,
    private readonly telegram: TelegramService,
    private readonly config: ConfigService,
  ) {}

  async requestWithdraw(
    user: User,
    dto: WithdrawRequestDto,
  ): Promise<{ success: boolean; message: string; requestId: number }> {
    const balance = parseFloat(String(user.balance));

    if (dto.amount < MIN_WITHDRAW) {
      throw new BadRequestException(`Минимальная сумма вывода: ${MIN_WITHDRAW} звёзд`);
    }
    if (dto.amount > balance) {
      throw new BadRequestException('Недостаточно звёзд на балансе');
    }

    await this.usersService.deductBalance(user.id, dto.amount);

    const req = this.withdrawRepo.create({
      userId: user.id,
      amount: String(dto.amount),
      wallet: dto.wallet?.trim() || null,
      status: 'pending',
    });
    const saved = await this.withdrawRepo.save(req);

    await this.notifyAdminsOfNewWithdraw(saved);

    return {
      success: true,
      message: `Заявка №${saved.id} на вывод ${dto.amount} звёзд принята. Ожидайте подтверждения.`,
      requestId: saved.id,
    };
  }

  async getUserHistory(userId: number) {
    return this.withdrawRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async getAdminList(status?: 'pending' | 'approved' | 'rejected') {
    const qb = this.withdrawRepo
      .createQueryBuilder('w')
      .leftJoinAndSelect('w.user', 'user')
      .orderBy('w.createdAt', 'DESC');

    if (status) {
      qb.andWhere('w.status = :status', { status });
    }
    return qb.getMany();
  }

  async approve(id: number, adminUser: User) {
    const req = await this.withdrawRepo.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!req) throw new NotFoundException('Заявка не найдена');
    if (req.status !== 'pending') {
      throw new BadRequestException(`Заявка уже обработана: ${req.status}`);
    }

    req.status = 'approved';
    req.processedAt = new Date();
    req.processedByAdminId = adminUser.id;
    await this.withdrawRepo.save(req);

    await this.telegram.sendMessage(
      req.user.telegramId,
      `✅ Вывод подтверждён!\n\n` +
        `Заявка №${req.id}: ${req.amount} звёзд успешно обработана.\n` +
        `Средства будут переведены на указанный кошелёк.`,
    );

    return { success: true, message: 'Заявка подтверждена' };
  }

  async reject(id: number, adminUser: User) {
    const req = await this.withdrawRepo.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!req) throw new NotFoundException('Заявка не найдена');
    if (req.status !== 'pending') {
      throw new BadRequestException(`Заявка уже обработана: ${req.status}`);
    }

    const amount = parseFloat(String(req.amount));
    await this.usersService.addBalance(req.userId, amount);

    req.status = 'rejected';
    req.processedAt = new Date();
    req.processedByAdminId = adminUser.id;
    await this.withdrawRepo.save(req);

    await this.telegram.sendMessage(
      req.user.telegramId,
      `❌ Заявка на вывод №${req.id} отклонена.\n\n` +
        `Сумма ${amount} звёзд возвращена на ваш баланс.`,
    );

    return { success: true, message: 'Заявка отклонена, средства возвращены' };
  }

  private async notifyAdminsOfNewWithdraw(req: WithdrawRequest) {
    const adminIds = this.config.get<string>('ADMIN_TELEGRAM_IDS') ?? '';
    const ids = adminIds.split(',').map((s) => s.trim()).filter(Boolean);

    const u = req.user;
    const text =
      `📤 <b>Новая заявка на вывод</b>\n\n` +
      `ID заявки: #${req.id}\n` +
      `Сумма: ${req.amount} звёзд\n` +
      `Кошелёк: ${req.wallet || 'не указан'}\n\n` +
      `Пользователь:\n` +
      `• ID: ${u.id}\n` +
      `• Telegram: @${u.username || '—'} (${u.telegramId})\n` +
      `• Имя: ${u.firstName || '—'}\n\n` +
      `Подтвердите в админ-панели.`;

    for (const telegramId of ids) {
      await this.telegram.sendMessage(telegramId, text);
    }
  }
}
