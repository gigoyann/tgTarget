import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { login, isInTelegram } from './auth';
import { api } from './api';
import type { UserMe } from './types';
import UserApp from './UserApp';

/**
 * Единая точка входа: авторизация → определение роли → админ или обычная страница.
 */
export default function Entry() {
  const [user, setUser] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!isInTelegram()) {
        setError('Откройте приложение из Telegram');
        setLoading(false);
        return;
      }
      const ok = await login();
      if (!mounted) return;
      if (!ok) {
        setError('Не удалось войти');
        setLoading(false);
        return;
      }
      try {
        const me = await api<UserMe>('/users/me');
        if (!mounted) return;
        setUser(me);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Ошибка загрузки');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <p className="error">{error}</p>
      </div>
    );
  }

  if (user?.isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  if (!user) {
    return <div className="loading">Загрузка...</div>;
  }

  return <UserApp initialUser={user} />;
}
