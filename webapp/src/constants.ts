/** Валюта приложения — звёзды Telegram (Telegram Stars) */
export const CURRENCY_SYMBOL = '⭐';
export const CURRENCY_NAME = 'звёзд';

/** Юзернейм бота для реферальной ссылки (без @). Задаётся в VITE_TELEGRAM_BOT_USERNAME */
const BOT_USERNAME = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'YourBot';

export function getReferralLink(referralCode: string): string {
  return `https://t.me/${BOT_USERNAME}?start=${referralCode}`;
}

/** Публичный URL аватарки бота для превью в пересланных сообщениях */
export function getBotAvatarUrl(): string {
  const base = import.meta.env.VITE_WEBAPP_URL || (typeof window !== 'undefined' ? window.location.origin : '');
  return `${base.replace(/\/$/, '')}/botAva.png`;
}

/** Текст приглашения для отправки друзьям вместе с реферальной ссылкой */
export const REFERRAL_INVITATION_TEXT =
  'Привет! 👋 Я собираю звёзды в этом боте — выполняю задания и получаю награды. Присоединяйся по моей ссылке, будем зарабатывать вместе:';

export function formatStars(value: number): string {
  return `${value} ${CURRENCY_SYMBOL}`;
}
