import { useEffect, useState } from 'react';
import { login, isInTelegram } from './auth';
import { api } from './api';
import type { UserMe, TaskItem, PostItem, GiftItem, GiftOrderItem, WithdrawItem } from './types';
import { showAlert, getTelegramUser } from './api';
import { PRIVACY_POLICY, BOT_RULES } from './legal';
import { CURRENCY_SYMBOL, formatStars, getReferralLink, getBotAvatarUrl, REFERRAL_INVITATION_TEXT } from './constants';
import Casino from './Casino';
import Raffle from './Raffle';

const NEED_CONSENT =
  (u: UserMe | null) =>
    !u?.policyAcceptedAt || !u?.broadcastConsentAt;

type UserTab = 'main' | 'tasks-history' | 'payments' | 'profile' | 'casino' | 'raffle' | 'gifts' | 'balance-history';

const ALL_TABS: { id: UserTab; label: string; icon: string }[] = [
  { id: 'main', label: 'Главная', icon: '◆' },
  { id: 'profile', label: 'Профиль', icon: '👤' },
  { id: 'gifts', label: 'Подарки', icon: '🎁' },
  { id: 'tasks-history', label: 'Задания', icon: '✓' },
  { id: 'raffle', label: 'Розыгрыш', icon: '🎡' },
  { id: 'casino', label: 'Казино', icon: '🎰' },
  { id: 'payments', label: 'Выплаты', icon: '⭐' },
  { id: 'balance-history', label: 'Начисления', icon: '📋' },
];

const BOTTOM_TAB_IDS: UserTab[] = ['main', 'gifts', 'tasks-history', 'raffle', 'profile'];

const BOTTOM_TABS = ALL_TABS.filter((t) => BOTTOM_TAB_IDS.includes(t.id));

interface UserAppProps {
  /** Передаётся из Entry после проверки роли — не дублируем запросы */
  initialUser?: UserMe | null;
}

export default function UserApp({ initialUser }: UserAppProps) {
  const [user, setUser] = useState<UserMe | null>(initialUser ?? null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<UserTab>('main');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [consentPolicy, setConsentPolicy] = useState(false);
  const [consentBroadcast, setConsentBroadcast] = useState(false);
  const [consentSubmitting, setConsentSubmitting] = useState(false);
  const [viewLegal, setViewLegal] = useState<'policy' | 'rules' | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [giftOrders, setGiftOrders] = useState<GiftOrderItem[]>([]);
  const [giftPurchasing, setGiftPurchasing] = useState<number | null>(null);
  const [selectedGift, setSelectedGift] = useState<GiftItem | null>(null);
  const [withdrawHistory, setWithdrawHistory] = useState<WithdrawItem[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const [me, taskList] = await Promise.all([
        api<UserMe>('/users/me'),
        api<TaskItem[]>('/tasks'),
      ]);
      setUser(me);
      setTasks(taskList);
      await loadPosts();
      loadWithdrawHistory();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  const loadTasksOnly = async () => {
    setError(null);
    try {
      const taskList = await api<TaskItem[]>('/tasks');
      setTasks(taskList);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async () => {
    try {
      const list = await api<PostItem[]>('/posts');
      setPosts(Array.isArray(list) ? list : []);
    } catch {
      setPosts([]);
    }
  };

  const loadGifts = async () => {
    try {
      const list = await api<GiftItem[]>('/gifts');
      setGifts(Array.isArray(list) ? list : []);
    } catch {
      setGifts([]);
    }
  };

  const loadGiftOrders = async () => {
    try {
      const list = await api<GiftOrderItem[]>('/gifts/my-orders');
      setGiftOrders(Array.isArray(list) ? list : []);
    } catch {
      setGiftOrders([]);
    }
  };

  const loadWithdrawHistory = async () => {
    try {
      const list = await api<WithdrawItem[]>('/withdraw/history');
      setWithdrawHistory(Array.isArray(list) ? list : []);
    } catch {
      setWithdrawHistory([]);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (initialUser) {
        await loadTasksOnly();
        await loadPosts();
        loadGifts();
        loadGiftOrders();
        loadWithdrawHistory();
        return;
      }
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
      await load();
      loadGifts();
      loadGiftOrders();
    })();
    return () => { mounted = false; };
  }, []);

  const handleComplete = async (taskId: number) => {
    try {
      const r = await api<{ reward: number }>('/tasks/complete', {
        method: 'POST',
        body: JSON.stringify({ taskId }),
      });
      showAlert(`Начислено: ${formatStars(r.reward)}`);
      await load();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount < 100) {
      showAlert('Минимальная сумма вывода: 100 звёзд');
      return;
    }
    setSubmitting(true);
    try {
      const r = await api<{ message: string }>('/withdraw', {
        method: 'POST',
        body: JSON.stringify({ amount }),
      });
      showAlert(r.message);
      setWithdrawAmount('');
      await load();
      loadWithdrawHistory();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePurchaseGift = async (giftId: number) => {
    const gift = gifts.find((g) => g.id === giftId);
    if (!gift) return;
    const price = parseFloat(gift.priceStars);
    if (user && parseFloat(String(user.balance)) < price) {
      showAlert(`Недостаточно звёзд. Нужно: ${price}`);
      return;
    }
    setGiftPurchasing(giftId);
    try {
      await api<{ id: number }>('/gifts/purchase', {
        method: 'POST',
        body: JSON.stringify({ giftId }),
      });
      showAlert('Заказ принят! Подарок будет отправлен после обработки.');
      await load();
      loadGiftOrders();
      loadWithdrawHistory();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setGiftPurchasing(null);
    }
  };

  const handleConsentSubmit = async () => {
    if (!consentPolicy || !consentBroadcast) {
      showAlert('Отметьте оба пункта для продолжения');
      return;
    }
    setConsentSubmitting(true);
    try {
      await api<{ policyAcceptedAt: string; broadcastConsentAt: string }>(
        '/users/me/consent',
        {
          method: 'PATCH',
          body: JSON.stringify({
            acceptPolicy: true,
            acceptBroadcast: true,
          }),
        },
      );
      await load();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка сохранения');
    } finally {
      setConsentSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (error && !user) {
    return (
      <div className="card">
        <p className="error">{error}</p>
      </div>
    );
  }

  if (user && NEED_CONSENT(user)) {
    const legalDoc = viewLegal === 'policy' ? PRIVACY_POLICY : viewLegal === 'rules' ? BOT_RULES : null;
    return (
      <>
        <div className="card">
          <h2 style={{ margin: '0 0 16px', fontSize: 20 }}>
            Согласие с условиями
          </h2>
          <p style={{ margin: '0 0 16px', fontSize: 14, lineHeight: 1.5 }}>
            Для использования приложения необходимо принять политику бота и дать
            согласие на рассылки. С документами можно ознакомиться по ссылкам ниже.
          </p>
          <p style={{ margin: '0 0 12px', fontSize: 14 }}>
            <button
              type="button"
              className="secondary"
              style={{ width: 'auto', padding: '8px 12px', marginRight: 8 }}
              onClick={() => setViewLegal('policy')}
            >
              Политика конфиденциальности
            </button>
            <button
              type="button"
              className="secondary"
              style={{ width: 'auto', padding: '8px 12px' }}
              onClick={() => setViewLegal('rules')}
            >
              Правила бота
            </button>
          </p>
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                cursor: 'pointer',
                marginBottom: 12,
              }}
            >
              <input
                type="checkbox"
                checked={consentPolicy}
                onChange={(e) => setConsentPolicy(e.target.checked)}
                style={{ marginTop: 4 }}
              />
              <span>
                Я согласен с политикой конфиденциальности и правилами бота
              </span>
            </label>
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={consentBroadcast}
                onChange={(e) => setConsentBroadcast(e.target.checked)}
                style={{ marginTop: 4 }}
              />
              <span>Я согласен получать рассылки от бота (уведомления, акции)</span>
            </label>
          </div>
          <button
            onClick={handleConsentSubmit}
            disabled={consentSubmitting || !consentPolicy || !consentBroadcast}
          >
            {consentSubmitting ? 'Сохранение...' : 'Принять и продолжить'}
          </button>
        </div>

        {legalDoc && (
          <div
            className="card"
            style={{
              position: 'fixed',
              left: 16,
              right: 16,
              top: 16,
              bottom: 16,
              overflow: 'auto',
              zIndex: 10,
              maxHeight: 'calc(100vh - 32px)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>{legalDoc.title}</h3>
              <button
                type="button"
                className="secondary"
                style={{ width: 'auto', padding: '8px 16px' }}
                onClick={() => setViewLegal(null)}
              >
                Закрыть
              </button>
            </div>
            <div
              style={{
                fontSize: 13,
                lineHeight: 1.6,
                whiteSpace: 'pre-line',
                color: 'var(--tg-theme-text-color)',
              }}
            >
              {legalDoc.content}
            </div>
          </div>
        )}
        {legalDoc && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.5)',
              zIndex: 9,
            }}
            onClick={() => setViewLegal(null)}
            aria-hidden
          />
        )}
      </>
    );
  }

  const completedList = [...(user?.completedTasks || [])].reverse();
  const tgUser = getTelegramUser();

  return (
    <div className="user-layout">
      {/* Полноэкранный просмотр поста */}
      {selectedPost && (
        <>
          <div
            className="news-post-full-backdrop"
            onClick={() => setSelectedPost(null)}
            aria-hidden
          />
          <div className="news-post-full" role="dialog" aria-modal aria-label="Пост">
            <button
              type="button"
              className="news-post-full-close"
              onClick={() => setSelectedPost(null)}
              aria-label="Закрыть"
            >
              ×
            </button>
            <div className="news-post-full-image">
              <img src={selectedPost.imageUrl} alt="" />
            </div>
            <div className="news-post-full-body">
              <span
                className={
                  selectedPost.badge === 'Промо'
                    ? 'news-card-badge news-card-badge--promo'
                    : 'news-card-badge'
                }
              >
                {selectedPost.badge}
              </span>
              <h2 className="news-post-full-title">{selectedPost.title}</h2>
              <time className="news-post-full-date">
                {new Date(selectedPost.createdAt).toLocaleDateString('ru', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </time>
              <p className="news-post-full-excerpt">{selectedPost.excerpt}</p>
            </div>
          </div>
        </>
      )}

      {/* Кнопка гамбургера — фиксированная слева вверху, всегда видна */}
      <button
        type="button"
        className="hamburger-btn hamburger-btn--fixed"
        onClick={() => setMenuOpen(true)}
        aria-label="Открыть меню"
        title="Меню"
      >
        <span className="hamburger-icon-svg" aria-hidden>
          <span /><span /><span />
        </span>
      </button>

      <header className="page-header">
        <div className="page-header-row">
          <span className="page-header-spacer" aria-hidden />
          <h1>
          {activeTab === 'main' && 'Новости'}
          {activeTab === 'tasks-history' && 'История заданий'}
          {activeTab === 'raffle' && 'Розыгрыш'}
          {activeTab === 'casino' && 'Казино'}
          {activeTab === 'gifts' && 'Подарки'}
          {activeTab === 'payments' && 'Выплаты'}
          {activeTab === 'profile' && 'Профиль'}
          {activeTab === 'balance-history' && 'История начислений'}
          </h1>
        </div>
        <p>
          {activeTab === 'main' && (user?.firstName || user?.username || 'Пользователь')}
          {activeTab !== 'main' && (user?.firstName || user?.username || '')}
        </p>
      </header>

      <main className="user-content">
        {activeTab === 'main' && (
          <div className="news-feed">
            <h2 className="news-feed-title">Новости и акции</h2>
            {posts.length === 0 ? (
              <p style={{ margin: 0, opacity: 0.8 }}>Пока нет новостей</p>
            ) : (
              posts.map((p) => (
                <article
                  key={p.id}
                  className="news-card card news-card-announce"
                  onClick={() => setSelectedPost(p)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedPost(p)}
                  aria-label={`Открыть: ${p.title}`}
                >
                  <div className="news-card-image">
                    <img src={p.imageUrl} alt="" />
                  </div>
                  <div className="news-card-body news-card-body-announce">
                    <h3 className="news-card-heading">{p.title}</h3>
                    <button type="button" className="news-card-open-btn" onClick={(e) => { e.stopPropagation(); setSelectedPost(p); }}>
                      Открыть
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {activeTab === 'casino' && (
          <Casino
            user={user}
            onBalanceUpdate={(newBalance) => setUser((u) => (u ? { ...u, balance: newBalance } : null))}
          />
        )}

        {activeTab === 'raffle' && <Raffle />}

        {activeTab === 'gifts' && (
          <>
            <section className="card gift-section">
              <h3>Каталог подарков</h3>
              <p style={{ margin: '0 0 12px', fontSize: 14, opacity: 0.8 }}>
                Оплатите подарок звёздами — мы отправим его вам в Telegram.
              </p>
              {gifts.length === 0 ? (
                <p style={{ margin: 0, opacity: 0.8 }}>Пока нет подарков</p>
              ) : (
                <div className="gift-grid">
                  {gifts.map((g) => {
                    const price = parseFloat(g.priceStars);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        className="gift-card"
                        onClick={() => setSelectedGift(g)}
                        aria-label={`Открыть: ${g.name}`}
                      >
                        <div className="gift-card-image">
                          {g.imageUrl ? (
                            <img src={g.imageUrl} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                          ) : (
                            <span className="gift-card-placeholder">🎁</span>
                          )}
                        </div>
                        <div className="gift-card-name">{g.name}</div>
                        <div className="gift-card-price">{formatStars(price)}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
            <section className="card">
              <h3>Мои заказы подарков</h3>
              {giftOrders.length === 0 ? (
                <p style={{ margin: 0, opacity: 0.8 }}>Пока нет заказов</p>
              ) : (
                <ul className="tasks-list" style={{ fontSize: 14 }}>
                  {giftOrders.map((o) => (
                    <li key={o.id} style={{ padding: '8px 0' }}>
                      <span>{o.gift?.name ?? 'Подарок'}</span>
                      <span style={{ margin: '0 8px', color: 'var(--tg-theme-hint-color)' }}>
                        — {o.status === 'sent' ? 'Отправлен' : 'Ожидает отправки'}
                      </span>
                      {o.sentAt && (
                        <span style={{ fontSize: 12, opacity: 0.8 }}>
                          {new Date(o.sentAt).toLocaleDateString('ru')}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {selectedGift && (
              <>
                <div className="news-post-full-backdrop" onClick={() => setSelectedGift(null)} aria-hidden />
                <div className="gift-full card" role="dialog" aria-modal aria-label="Подарок">
                  <button
                    type="button"
                    className="news-post-full-close"
                    onClick={() => setSelectedGift(null)}
                    aria-label="Закрыть"
                  >
                    ×
                  </button>
                  <div className="gift-full-image">
                    {selectedGift.imageUrl ? (
                      <img src={selectedGift.imageUrl} alt="" />
                    ) : (
                      <span className="gift-card-placeholder" style={{ fontSize: 64 }}>🎁</span>
                    )}
                  </div>
                  <div className="gift-full-body">
                    <h2 className="gift-full-title">{selectedGift.name}</h2>
                    {selectedGift.description && (
                      <p className="gift-full-description">{selectedGift.description}</p>
                    )}
                    <p className="gift-full-price">{formatStars(parseFloat(selectedGift.priceStars))}</p>
                    <div className="gift-full-actions">
                      <button
                        type="button"
                        disabled={
                          !user ||
                          parseFloat(String(user.balance)) < parseFloat(selectedGift.priceStars) ||
                          giftPurchasing === selectedGift.id
                        }
                        onClick={() => {
                          handlePurchaseGift(selectedGift.id);
                          setSelectedGift(null);
                        }}
                      >
                        {giftPurchasing === selectedGift.id
                          ? 'Оформление...'
                          : user && parseFloat(String(user.balance)) >= parseFloat(selectedGift.priceStars)
                            ? 'Выбрать подарок'
                            : 'Недостаточно звёзд'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {activeTab === 'tasks-history' && (
          <section className="card">
            <h3>Выполненные задания</h3>
            {!completedList.length ? (
              <p style={{ margin: 0, opacity: 0.8 }}>Пока нет выполненных заданий</p>
            ) : (
              <ul className="tasks-list" style={{ fontSize: 14 }}>
                {completedList.map((r, i) => (
                  <li key={i} style={{ padding: '8px 0' }}>
                    <span style={{ opacity: 0.9 }}>
                      {new Date(r.date).toLocaleDateString('ru', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span style={{ margin: '0 8px', color: 'var(--tg-theme-hint-color)' }}>—</span>
                    <span>{r.type}</span>
                    <span className="task-reward" style={{ marginLeft: 8 }}>+{formatStars(r.reward)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {activeTab === 'payments' && (
          <>
            <section className="card">
              <h3>Заявка на вывод звёзд</h3>
              <input
                type="number"
                className="input"
                placeholder="Сумма (мин. 100 звёзд)"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                min={1}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={handleWithdraw} disabled={submitting}>
                  {submitting ? 'Отправка...' : 'Отправить заявку'}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setWithdrawAmount('')}
                >
                  Очистить
                </button>
              </div>
            </section>
            <section className="card">
              <h3>История заявок на вывод</h3>
              {withdrawHistory.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14, opacity: 0.8 }}>Пока нет заявок</p>
              ) : (
                <ul className="tasks-list" style={{ fontSize: 14 }}>
                  {withdrawHistory.map((w) => {
                    const statusLabel =
                      w.status === 'pending'
                        ? 'Ожидает'
                        : w.status === 'approved'
                          ? 'Подтверждена'
                          : 'Отклонена';
                    const statusColor =
                      w.status === 'approved'
                        ? 'var(--accent-emerald)'
                        : w.status === 'rejected'
                          ? 'var(--accent-rose)'
                          : 'var(--accent-amber)';
                    return (
                      <li key={w.id} style={{ padding: '10px 0', display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                        <span style={{ opacity: 0.9 }}>
                          {new Date(w.createdAt).toLocaleDateString('ru', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                        <span style={{ color: 'var(--tg-theme-hint-color)' }}>•</span>
                        <span>#{w.id} — {formatStars(parseFloat(w.amount))}</span>
                        {w.wallet && <span style={{ color: 'var(--tg-theme-hint-color)', fontSize: 12 }}>({w.wallet})</span>}
                        <span style={{ color: statusColor, fontWeight: 500 }}>— {statusLabel}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}

        {activeTab === 'balance-history' && (
          <section className="card">
            <h3>История начислений звёзд</h3>
            {!completedList.length ? (
              <p style={{ margin: 0, opacity: 0.8 }}>Пока нет начислений</p>
            ) : (
              <ul className="tasks-list" style={{ fontSize: 14 }}>
                {completedList.map((r, i) => (
                  <li key={i} style={{ padding: '8px 0' }}>
                    <span style={{ opacity: 0.9 }}>
                      {new Date(r.date).toLocaleDateString('ru', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span style={{ margin: '0 8px', color: 'var(--tg-theme-hint-color)' }}>—</span>
                    <span>{r.type}</span>
                    <span className="task-reward" style={{ marginLeft: 8 }}>+{formatStars(r.reward)}</span>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="secondary"
              style={{ marginTop: 16, width: 'auto' }}
              onClick={() => setActiveTab('profile')}
            >
              ← Назад к профилю
            </button>
          </section>
        )}

        {activeTab === 'profile' && (
          <>
            <section className="card profile-card">
              <h3>Профиль</h3>
              <div className="profile-info">
                <div className="profile-avatar">
                  {tgUser?.photo_url ? (
                    <img src={tgUser.photo_url} alt="" width={64} height={64} />
                  ) : (
                    <span className="profile-avatar-placeholder">
                      {(tgUser?.first_name?.[0] || user?.firstName?.[0] || '?').toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="profile-details">
                  <div className="profile-name">
                    {tgUser
                      ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ')
                      : user?.firstName ?? 'Пользователь'}
                    {tgUser?.is_premium && (
                      <span className="profile-premium" title="Telegram Premium">✨</span>
                    )}
                  </div>
                  {(tgUser?.username || user?.username) && (
                    <div className="profile-username">
                      @{tgUser?.username || user?.username}
                    </div>
                  )}
                  <div className="profile-balance">
                    Баланс: <span className="balance-value">{user?.balance ?? 0} {CURRENCY_SYMBOL}</span>
                  </div>
                  {user?.referralCode && (
                    <div className="profile-referral">
                      Реферальный код: <code>{user.referralCode}</code>
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section className="card">
              <h3>История начислений звёзд</h3>
              <p style={{ margin: '0 0 12px', fontSize: 14, opacity: 0.9 }}>
                Все начисления за выполненные задания и бонусы.
              </p>
              <button
                type="button"
                className="secondary"
                style={{ width: '100%', padding: '10px 16px', textAlign: 'left' }}
                onClick={() => setActiveTab('balance-history')}
              >
                Открыть историю начислений →
              </button>
            </section>

            <section className="card">
              <h3>История выводов</h3>
              <p style={{ margin: '0 0 12px', fontSize: 14, opacity: 0.9 }}>
                Ваши заявки на вывод звёзд и их статус.
              </p>
              <button
                type="button"
                className="secondary"
                style={{ width: '100%', padding: '10px 16px', textAlign: 'left' }}
                onClick={() => setActiveTab('payments')}
              >
                Открыть историю выводов →
              </button>
            </section>

            {user?.referralCode && (
              <section className="card">
                <h3>Пригласи друзей</h3>
                <p style={{ margin: '0 0 12px', fontSize: 14, opacity: 0.9 }}>
                  Поделись ссылкой — за каждого друга ты получишь бонус к наградам. Отправь приглашение в любой чат.
                </p>
                <button
                  type="button"
                  style={{ width: '100%', marginBottom: 12 }}
                  onClick={() => {
                    const referralLink = getReferralLink(user.referralCode);
                    const avatarUrl = getBotAvatarUrl();
                    const fullText = `${REFERRAL_INVITATION_TEXT}\n\n${referralLink}`;
                    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(avatarUrl)}&text=${encodeURIComponent(fullText)}`;
                    if (window.Telegram?.WebApp?.openLink) {
                      window.Telegram.WebApp.openLink(shareUrl);
                    } else {
                      window.open(shareUrl, '_blank', 'noopener');
                    }
                  }}
                >
                  📤 Пригласить друзей
                </button>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <p style={{ margin: 0, fontFamily: 'monospace', fontSize: 13, wordBreak: 'break-all', opacity: 0.85, flex: '1 1 100%' }}>
                    {getReferralLink(user.referralCode)}
                  </p>
                  <button
                    type="button"
                    className="secondary"
                    style={{ width: 'auto', padding: '8px 12px' }}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(getReferralLink(user.referralCode));
                        showAlert('Ссылка скопирована');
                      } catch {
                        showAlert('Не удалось скопировать');
                      }
                    }}
                  >
                    Копировать ссылку
                  </button>
                </div>
                <p style={{ margin: '8px 0 0', fontSize: 12, opacity: 0.7 }}>
                  Или скопируй и отправь вручную в любой чат
                </p>
              </section>
            )}

            <section className="card">
              <h3>Документы</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  type="button"
                  className="secondary"
                  style={{ width: 'auto', padding: '10px 16px', textAlign: 'left' }}
                  onClick={() => setViewLegal('policy')}
                >
                  Политика конфиденциальности
                </button>
                <button
                  type="button"
                  className="secondary"
                  style={{ width: 'auto', padding: '10px 16px', textAlign: 'left' }}
                  onClick={() => setViewLegal('rules')}
                >
                  Правила бота
                </button>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Боковое меню (гамбургер), открывается слева */}
      {menuOpen && (
        <>
          <div
            className="hamburger-backdrop"
            onClick={() => setMenuOpen(false)}
            aria-hidden
          />
          <aside className="hamburger-menu" aria-label="Меню навигации">
            <div className="hamburger-header">
              <span className="hamburger-title">Меню</span>
              <button
                type="button"
                className="hamburger-close"
                onClick={() => setMenuOpen(false)}
                aria-label="Закрыть меню"
              >
                ×
              </button>
            </div>
            <nav className="hamburger-nav">
              {ALL_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`hamburger-item ${activeTab === tab.id ? 'hamburger-item--active' : ''}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMenuOpen(false);
                  }}
                >
                  <span className="hamburger-icon">{tab.icon}</span>
                  <span className="hamburger-label">{tab.label}</span>
                </button>
              ))}
            </nav>
          </aside>
        </>
      )}

      <nav className="user-nav" aria-label="Меню">
        {BOTTOM_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`user-nav-item ${activeTab === tab.id ? 'user-nav-item--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            <span className="user-nav-icon">{tab.icon}</span>
            <span className="user-nav-label">{tab.label}</span>
          </button>
        ))}
      </nav>

      {viewLegal && (
        <>
          <div
            className="card"
            style={{
              position: 'fixed',
              left: 16,
              right: 16,
              top: 16,
              bottom: 16,
              overflow: 'auto',
              zIndex: 10,
              maxHeight: 'calc(100vh - 32px)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>{(viewLegal === 'policy' ? PRIVACY_POLICY : BOT_RULES).title}</h3>
              <button
                type="button"
                className="secondary"
                style={{ width: 'auto', padding: '8px 16px' }}
                onClick={() => setViewLegal(null)}
              >
                Закрыть
              </button>
            </div>
            <div
              style={{
                fontSize: 13,
                lineHeight: 1.6,
                whiteSpace: 'pre-line',
                color: 'var(--tg-theme-text-color)',
              }}
            >
              {(viewLegal === 'policy' ? PRIVACY_POLICY : BOT_RULES).content}
            </div>
          </div>
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.5)',
              zIndex: 9,
            }}
            onClick={() => setViewLegal(null)}
            aria-hidden
          />
        </>
      )}
    </div>
  );
}
