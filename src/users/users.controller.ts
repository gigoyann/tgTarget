import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';
import { TelegramService } from '../telegram/telegram.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { User } from './entities/user.entity';
import { UpdateConsentDto } from './dto';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
    private readonly telegramService: TelegramService,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: User) {
    const adminIds = this.config.get<string>('ADMIN_TELEGRAM_IDS') ?? '';
    const isAdmin = adminIds
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .includes(user.telegramId);

    return {
      id: user.id,
      telegramId: user.telegramId,
      username: user.username,
      firstName: user.firstName,
      balance: parseFloat(String(user.balance)),
      completedTasks: user.completedTasks,
      referralCode: user.referralCode,
      referredById: user.referredById,
      policyAcceptedAt: user.policyAcceptedAt?.toISOString() ?? null,
      broadcastConsentAt: user.broadcastConsentAt?.toISOString() ?? null,
      isAdmin,
    };
  }

  @Patch('me/consent')
  @UseGuards(JwtAuthGuard)
  async updateConsent(@CurrentUser() user: User, @Body() dto: UpdateConsentDto) {
    const updated = await this.usersService.setConsents(user.id, {
      acceptPolicy: dto.acceptPolicy,
      acceptBroadcast: dto.acceptBroadcast,
    });
    return {
      policyAcceptedAt: updated.policyAcceptedAt?.toISOString() ?? null,
      broadcastConsentAt: updated.broadcastConsentAt?.toISOString() ?? null,
    };
  }

  /** Отправить пользователю в личку с ботом сообщение с фото и текстом приглашения — можно переслать друзьям. */
  @Post('me/send-referral-invitation')
  @UseGuards(JwtAuthGuard)
  async sendReferralInvitation(@CurrentUser() user: User) {
    if (!user.referralCode) {
      return { ok: false, message: 'Реферальный код не найден' };
    }
    const sent = await this.telegramService.sendReferralInvitation(
      user.telegramId,
      user.referralCode,
    );
    return {
      ok: sent,
      message: sent
        ? 'Сообщение с приглашением отправлено вам в личку с ботом. Перешлите его друзьям.'
        : 'Не удалось отправить. Попробуйте позже.',
    };
  }
}
