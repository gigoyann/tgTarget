const API_BASE = import.meta.env.VITE_API_URL || '';

export function getApiBase(): string {
  return API_BASE;
}

function getToken(): string | null {
  return localStorage.getItem('token');
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(options.headers as Record<string, string>),
  };
  const res = await fetch(API_BASE + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { message?: string }).message || res.statusText;
    throw new Error(msg);
  }
  return data as T;
}

export function setToken(token: string): void {
  localStorage.setItem('token', token);
}

export function clearToken(): void {
  localStorage.removeItem('token');
}

export function getInitData(): string | null {
  if (window.Telegram?.WebApp?.initData) {
    return window.Telegram.WebApp.initData;
  }
  return null;
}

/** Данные пользователя из Telegram (фото, имя, username) — доступны только в Mini App */
export function getTelegramUser(): import('./types').TelegramWebAppUser | null {
  return window.Telegram?.WebApp?.initDataUnsafe?.user ?? null;
}

export function showAlert(msg: string): void {
  if (window.Telegram?.WebApp?.showAlert) {
    window.Telegram.WebApp.showAlert(msg);
  } else {
    alert(msg);
  }
}

/** Загрузка картинки для поста. Возвращает полный URL для сохранения в imageUrl. */
export async function uploadPostImage(file: File): Promise<string> {
  const token = getToken();
  const form = new FormData();
  form.append('image', file);
  const res = await fetch(API_BASE + '/posts/admin/upload', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { message?: string }).message || res.statusText;
    throw new Error(msg);
  }
  const path = (data as { url?: string }).url;
  if (!path) throw new Error('Нет URL в ответе');
  return path.startsWith('http') ? path : API_BASE + path;
}
