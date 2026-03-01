/** Данные пользователя из Telegram WebApp (фото, имя, username) */
export interface TelegramWebAppUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
  photo_url?: string;
}

export interface CompletedTaskRecord {
  taskId: number;
  date: string;
  type: string;
  status: string;
  reward: number;
}

export interface UserMe {
  id: number;
  telegramId: string;
  username: string | null;
  firstName: string | null;
  balance: number;
  completedTasks: CompletedTaskRecord[];
  referralCode: string;
  referredById: number | null;
  policyAcceptedAt: string | null;
  broadcastConsentAt: string | null;
  isAdmin?: boolean;
}

export interface TaskItem {
  id: number;
  type: string;
  link: string;
  reward: number;
  title: string | null;
}

/** Задание в админке: полные поля с бэкенда */
export interface TaskAdmin {
  id: number;
  type: string;
  link: string;
  reward: number;
  title: string | null;
  completionCount: number;
  completionLimit: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Пост новости для главной */
export interface PostItem {
  id: number;
  title: string;
  excerpt: string;
  imageUrl: string;
  badge: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Подарок в каталоге */
export interface GiftItem {
  id: number;
  name: string;
  priceStars: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** Заявка на вывод */
export interface WithdrawItem {
  id: number;
  userId: number;
  amount: string;
  wallet: string | null;
  status: 'pending' | 'approved' | 'rejected';
  processedAt: string | null;
  processedByAdminId: number | null;
  createdAt: string;
  user?: { id: number; telegramId: string; firstName: string | null; username: string | null };
}

/** Заказ подарка */
export interface GiftOrderItem {
  id: number;
  userId: number;
  giftId: number;
  status: 'pending' | 'sent';
  recipientTelegramId: string | null;
  sentAt: string | null;
  createdAt: string;
  gift?: GiftItem;
  user?: { id: number; telegramId: string; firstName: string | null; username: string | null };
}
