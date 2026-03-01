import { api, getInitData, setToken, clearToken } from './api';

export async function login(): Promise<boolean> {
  const initData = getInitData();
  if (!initData) return false;
  try {
    const { access_token } = await api<{ access_token: string }>('/auth', {
      method: 'POST',
      body: JSON.stringify({ initData }),
    });
    setToken(access_token);
    return true;
  } catch {
    clearToken();
    return false;
  }
}

export function isInTelegram(): boolean {
  return Boolean(getInitData());
}
