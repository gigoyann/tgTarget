import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  validateTelegramInitData,
  isInitDataFresh,
  parseTelegramUserFromInitData,
} from './telegram-init-data.util';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async loginWithTelegram(initData: string): Promise<{ access_token: string }> {
    const botToken = this.config.get<string>('TELEGRAM_BOT_TOKEN');
    if (!botToken) throw new UnauthorizedException('Bot not configured');

    if (!validateTelegramInitData(initData, botToken)) {
      throw new UnauthorizedException('Invalid Telegram initData signature');
    }
    if (!isInitDataFresh(initData)) {
      throw new UnauthorizedException('initData expired');
    }

    const tgUser = parseTelegramUserFromInitData(initData);
    if (!tgUser) throw new UnauthorizedException('User not found in initData');

    const { user } = await this.usersService.findOrCreateByTelegram({
      telegramId: String(tgUser.id),
      username: tgUser.username ?? null,
      firstName: tgUser.first_name ?? null,
    });

    const payload = { sub: user.id, telegramId: user.telegramId };
    const access_token = this.jwtService.sign(payload);
    return { access_token };
  }

  async validateJwtPayload(payload: { sub: number }) {
    return this.usersService.findById(payload.sub);
  }
}
