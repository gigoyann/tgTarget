import * as crypto from 'crypto';

/**
 * Проверка подлинности Telegram WebApp initData.
 * Документация: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function validateTelegramInitData(initData: string, botToken: string): boolean {
  if (!initData || !botToken) return false;

  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    params.delete('hash');

    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken)
      .digest();

    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    return calculatedHash === hash;
  } catch {
    return false;
  }
}

/**
 * Проверка срока действия initData (не старше 24 часов).
 */
export function isInitDataFresh(initData: string): boolean {
  try {
    const params = new URLSearchParams(initData);
    const authDate = params.get('auth_date');
    if (!authDate) return false;
    const timestamp = parseInt(authDate, 10);
    const now = Math.floor(Date.now() / 1000);
    const maxAge = 24 * 60 * 60; // 24 hours
    return now - timestamp < maxAge;
  } catch {
    return false;
  }
}

/**
 * Извлечение user из initData (без проверки подписи — только парсинг).
 */
export interface TelegramWebAppUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export function parseTelegramUserFromInitData(initData: string): TelegramWebAppUser | null {
  try {
    const params = new URLSearchParams(initData);
    const userStr = params.get('user');
    if (!userStr) return null;
    return JSON.parse(decodeURIComponent(userStr)) as TelegramWebAppUser;
  } catch {
    return null;
  }
}
