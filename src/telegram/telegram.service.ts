import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Telegraf, Context } from 'telegraf';
import { UsersService } from '../users/users.service';

const REFERRAL_INVITATION_TEXT =
  'Привет! 👋 Я собираю звёзды в этом боте — выполняю задания и получаю награды. Присоединяйся по моей ссылке, будем зарабатывать вместе:';

@Injectable()
export class TelegramService implements OnModuleInit {
  private bot: Telegraf<Context> | null = null;
  private botUsername: string | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  onModuleInit() {
    const token = this.config.get<string>('TELEGRAM_BOT_TOKEN');
    const webAppUrl = this.config.get<string>('WEBAPP_URL');
    if (!token) return;

    this.bot = new Telegraf(token);

    this.bot.telegram.getMe().then((me) => {
      this.botUsername = me.username ?? null;
    }).catch(() => {});

    this.bot.start(async (ctx) => {
      const payload = ctx.startPayload?.trim(); // реферальный код из /start REFCODE
      const telegramId = ctx.from?.id?.toString();
      const username = ctx.from?.username ?? null;
      const firstName = ctx.from?.first_name ?? null;

      if (telegramId) {
        const { user, created } = await this.usersService.findOrCreateByTelegram({
          telegramId,
          username,
          firstName,
        });
        if (payload && !user.referredById) {
          const referrer = await this.usersService.findByReferralCode(payload);
          if (referrer && referrer.id !== user.id) {
            await this.usersService.setReferredBy(user.id, referrer.id);
            if (created) {
              await this.usersService.applyReferralBonus(user.id, referrer.id);
            }
          }
        }
      }

      const isPlaceholder =
        !webAppUrl ||
        webAppUrl.includes('your-domain.com') ||
        webAppUrl.includes('example.com');

      if (isPlaceholder) {
        return ctx.reply(
          'Добро пожаловать! Приложение пока не настроено.\n\n' +
            'В файле .env укажите WEBAPP_URL — HTTPS-адрес вашего WebApp (например из ngrok). ' +
            'Подробнее в LOCAL_DEV.md в корне проекта.',
        );
      }

      return ctx.reply(
        'Добро пожаловать! Нажмите кнопку ниже, чтобы открыть приложение.',
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Открыть приложение', web_app: { url: webAppUrl } }],
            ],
          },
        },
      );
    });

    this.bot.launch().catch(() => {});
  }

  getBot(): Telegraf<Context> | null {
    return this.bot;
  }

  /** Отправить сообщение пользователю по telegramId. */
  async sendMessage(telegramId: string, text: string): Promise<boolean> {
    if (!this.bot) return false;
    try {
      await this.bot.telegram.sendMessage(telegramId, text, {
        parse_mode: 'HTML',
      });
      return true;
    } catch {
      return false;
    }
  }

  /** Реферальная ссылка для кода (юзернейм бота берётся из getMe). */
  getReferralLink(referralCode: string): string {
    const username = this.botUsername || this.config.get<string>('TELEGRAM_BOT_USERNAME') || 'YourBot';
    return `https://t.me/${username}?start=${referralCode}`;
  }

  /** Отправить пользователю в личку сообщение с фото и текстом приглашения для пересылки друзьям. */
  async sendReferralInvitation(telegramId: string, referralCode: string): Promise<boolean> {
    if (!this.bot) return false;
    const webAppUrl = (this.config.get<string>('WEBAPP_URL') || '').replace(/\/$/, '');
    const photoUrl = `${webAppUrl}/botAva.png`;
    const link = this.getReferralLink(referralCode);
    const caption = `${REFERRAL_INVITATION_TEXT}\n\n${link}`;
    try {
      await this.bot.telegram.sendPhoto(telegramId, photoUrl, {
        caption,
        parse_mode: undefined,
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Проверить, подписан ли пользователь на канал/чат.
   * Бот должен быть администратором канала.
   * @param chatId — @username канала или числовой id (например -100123456)
   * @param userId — telegram id пользователя
   * @returns true если пользователь member/administrator/creator, false если нет или ошибка
   */
  async isChatMember(chatId: string, userId: string): Promise<boolean> {
    if (!this.bot) return false;
    try {
      const member = await this.bot.telegram.getChatMember(chatId, parseInt(userId, 10));
      const status = member.status as string;
      return status === 'member' || status === 'administrator' || status === 'creator';
    } catch {
      return false;
    }
  }
}
