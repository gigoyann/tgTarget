import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { login, isInTelegram } from './auth';
import { api, showAlert, uploadPostImage } from './api';
import type { UserMe, TaskAdmin, PostItem, GiftItem, GiftOrderItem, WithdrawItem } from './types';
import { formatStars } from './constants';

const TASK_TYPES = [
  { value: 'view_channel', label: 'Просмотр канала' },
  { value: 'subscribe', label: 'Подписка' },
  { value: 'click_link', label: 'Переход по ссылке' },
] as const;

function normTask(t: TaskAdmin & { reward?: string }): TaskAdmin {
  return {
    ...t,
    reward: typeof t.reward === 'string' ? parseFloat(t.reward) : (t.reward ?? 0),
  };
}

export default function AdminPanel() {
  const [tasks, setTasks] = useState<TaskAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    type: 'click_link' as string,
    link: '',
    reward: '',
    completionLimit: '',
    isActive: true,
    title: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [postFormOpen, setPostFormOpen] = useState(false);
  const [postEditId, setPostEditId] = useState<number | null>(null);
  const [postForm, setPostForm] = useState({
    title: '',
    excerpt: '',
    imageUrl: '',
    badge: 'Новость',
    isPublished: true,
  });
  const [postSubmitting, setPostSubmitting] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const postImageInputRef = useRef<HTMLInputElement>(null);

  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [giftOrders, setGiftOrders] = useState<GiftOrderItem[]>([]);
  const [giftOrderFilter, setGiftOrderFilter] = useState<'all' | 'pending' | 'sent'>('pending');
  const [giftFormOpen, setGiftFormOpen] = useState(false);
  const [giftEditId, setGiftEditId] = useState<number | null>(null);
  const [giftForm, setGiftForm] = useState({
    name: '',
    priceStars: '',
    description: '',
    imageUrl: '',
    isActive: true,
    sortOrder: 0,
  });
  const [giftSubmitting, setGiftSubmitting] = useState(false);
  const [giftOrderSending, setGiftOrderSending] = useState<number | null>(null);

  const [withdrawRequests, setWithdrawRequests] = useState<WithdrawItem[]>([]);
  const [withdrawFilter, setWithdrawFilter] = useState<'pending' | 'approved' | 'rejected' | ''>('pending');
  const [withdrawActionId, setWithdrawActionId] = useState<number | null>(null);

  const loadUser = async () => {
    const me = await api<UserMe>('/users/me');
    if (!me.isAdmin) {
      setError('Доступ запрещён');
      setLoading(false);
      return;
    }
    return me;
  };

  const loadTasks = async () => {
    const list = await api<(TaskAdmin & { reward?: string })[]>('/tasks/admin');
    setTasks(list.map(normTask));
  };

  const loadPosts = async () => {
    const list = await api<PostItem[]>('/posts/admin');
    setPosts(list);
  };

  const loadGifts = async () => {
    const list = await api<GiftItem[]>('/gifts/admin');
    setGifts(list);
  };

  const loadGiftOrders = async (filter?: 'all' | 'pending' | 'sent') => {
    const status = filter ?? giftOrderFilter;
    const url = status === 'all' ? '/gifts/admin/orders' : `/gifts/admin/orders?status=${status}`;
    const list = await api<GiftOrderItem[]>(url);
    setGiftOrders(list);
  };

  const loadWithdrawRequests = async (status?: string) => {
    const q = status ? `?status=${status}` : '';
    const list = await api<WithdrawItem[]>(`/withdraw/admin${q}`);
    setWithdrawRequests(Array.isArray(list) ? list : []);
  };

  const approveWithdraw = async (id: number) => {
    setWithdrawActionId(id);
    try {
      await api(`/withdraw/admin/${id}/approve`, { method: 'POST' });
      showAlert('Заявка подтверждена. Пользователь уведомлён.');
      await loadWithdrawRequests(withdrawFilter || undefined);
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setWithdrawActionId(null);
    }
  };

  const rejectWithdraw = async (id: number) => {
    if (!confirm('Отклонить заявку? Средства будут возвращены пользователю.')) return;
    setWithdrawActionId(id);
    try {
      await api(`/withdraw/admin/${id}/reject`, { method: 'POST' });
      showAlert('Заявка отклонена. Средства возвращены.');
      await loadWithdrawRequests(withdrawFilter || undefined);
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setWithdrawActionId(null);
    }
  };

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
        const u = await loadUser();
        if (!mounted || !u?.isAdmin) return;
        await Promise.all([loadTasks(), loadPosts(), loadGifts(), loadGiftOrders(), loadWithdrawRequests('pending')]);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Ошибка загрузки');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const openCreate = () => {
    setForm({
      type: 'click_link',
      link: '',
      reward: '',
      completionLimit: '',
      isActive: true,
      title: '',
    });
    setCreateOpen(true);
    setEditId(null);
  };

  const openEdit = (t: TaskAdmin) => {
    setForm({
      type: t.type,
      link: t.link,
      reward: String(t.reward),
      completionLimit: t.completionLimit != null ? String(t.completionLimit) : '',
      isActive: t.isActive,
      title: t.title ?? '',
    });
    setEditId(t.id);
    setCreateOpen(false);
  };

  const closeForm = () => {
    setCreateOpen(false);
    setEditId(null);
  };

  const submitCreate = async () => {
    const reward = parseFloat(form.reward);
    if (!form.link.trim() || isNaN(reward) || reward < 0) {
      showAlert('Заполните ссылку и награду (звёзды)');
      return;
    }
    setSubmitting(true);
    try {
      await api('/tasks/admin', {
        method: 'POST',
        body: JSON.stringify({
          type: form.type,
          link: form.link.trim(),
          reward,
          completionLimit: form.completionLimit.trim() ? parseInt(form.completionLimit, 10) : null,
          isActive: form.isActive,
          title: form.title.trim() || null,
        }),
      });
      showAlert('Задание создано');
      closeForm();
      await loadTasks();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setSubmitting(false);
    }
  };

  const submitEdit = async () => {
    if (editId == null) return;
    const reward = parseFloat(form.reward);
    if (!form.link.trim() || isNaN(reward) || reward < 0) {
      showAlert('Заполните ссылку и награду (звёзды)');
      return;
    }
    setSubmitting(true);
    try {
      await api(`/tasks/admin/${editId}`, {
        method: 'PUT',
        body: JSON.stringify({
          type: form.type,
          link: form.link.trim(),
          reward,
          completionLimit: form.completionLimit.trim() ? parseInt(form.completionLimit, 10) : null,
          isActive: form.isActive,
          title: form.title.trim() || null,
        }),
      });
      showAlert('Задание обновлено');
      closeForm();
      await loadTasks();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setSubmitting(false);
    }
  };

  const openCreatePost = () => {
    setPostForm({ title: '', excerpt: '', imageUrl: '', badge: 'Новость', isPublished: true });
    setPostFormOpen(true);
    setPostEditId(null);
  };

  const openEditPost = (p: PostItem) => {
    setPostForm({
      title: p.title,
      excerpt: p.excerpt,
      imageUrl: p.imageUrl,
      badge: p.badge,
      isPublished: p.isPublished,
    });
    setPostEditId(p.id);
    setPostFormOpen(false);
  };

  const closePostForm = () => {
    setPostFormOpen(false);
    setPostEditId(null);
  };

  const submitCreatePost = async () => {
    if (!postForm.title.trim() || !postForm.excerpt.trim() || !postForm.imageUrl.trim()) {
      showAlert('Заполните заголовок, текст и ссылку на картинку');
      return;
    }
    setPostSubmitting(true);
    try {
      await api('/posts/admin', {
        method: 'POST',
        body: JSON.stringify({
          title: postForm.title.trim(),
          excerpt: postForm.excerpt.trim(),
          imageUrl: postForm.imageUrl.trim(),
          badge: postForm.badge.trim() || 'Новость',
          isPublished: postForm.isPublished,
        }),
      });
      showAlert('Пост создан');
      closePostForm();
      await loadPosts();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setPostSubmitting(false);
    }
  };

  const submitEditPost = async () => {
    if (postEditId == null) return;
    if (!postForm.title.trim() || !postForm.excerpt.trim() || !postForm.imageUrl.trim()) {
      showAlert('Заполните заголовок, текст и ссылку на картинку');
      return;
    }
    setPostSubmitting(true);
    try {
      await api(`/posts/admin/${postEditId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: postForm.title.trim(),
          excerpt: postForm.excerpt.trim(),
          imageUrl: postForm.imageUrl.trim(),
          badge: postForm.badge.trim() || 'Новость',
          isPublished: postForm.isPublished,
        }),
      });
      showAlert('Пост обновлён');
      closePostForm();
      await loadPosts();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setPostSubmitting(false);
    }
  };

  const deletePost = async (id: number) => {
    if (!confirm('Удалить пост?')) return;
    try {
      await api(`/posts/admin/${id}`, { method: 'DELETE' });
      showAlert('Пост удалён');
      await loadPosts();
      if (postEditId === id) closePostForm();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    }
  };

  const handlePostImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|gif|webp)$/i.test(file.type)) {
      showAlert('Выберите изображение (JPEG, PNG, GIF или WebP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showAlert('Размер файла не более 5 МБ');
      return;
    }
    setImageUploading(true);
    try {
      const url = await uploadPostImage(file);
      setPostForm((f) => ({ ...f, imageUrl: url }));
      showAlert('Картинка загружена');
    } catch (err) {
      showAlert(err instanceof Error ? err.message : 'Ошибка загрузки');
    } finally {
      setImageUploading(false);
      if (postImageInputRef.current) postImageInputRef.current.value = '';
    }
  };

  const openCreateGift = () => {
    setGiftForm({ name: '', priceStars: '', description: '', imageUrl: '', isActive: true, sortOrder: 0 });
    setGiftFormOpen(true);
    setGiftEditId(null);
  };

  const openEditGift = (g: GiftItem) => {
    setGiftForm({
      name: g.name,
      priceStars: g.priceStars,
      description: g.description ?? '',
      imageUrl: g.imageUrl ?? '',
      isActive: g.isActive,
      sortOrder: g.sortOrder,
    });
    setGiftEditId(g.id);
    setGiftFormOpen(false);
  };

  const closeGiftForm = () => {
    setGiftFormOpen(false);
    setGiftEditId(null);
  };

  const submitGift = async () => {
    const price = parseFloat(giftForm.priceStars);
    if (!giftForm.name.trim() || isNaN(price) || price < 1) {
      showAlert('Укажите название и цену (звёзды)');
      return;
    }
    setGiftSubmitting(true);
    try {
      if (giftEditId != null) {
        await api(`/gifts/admin/${giftEditId}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: giftForm.name.trim(),
            priceStars: price,
            description: giftForm.description.trim() || undefined,
            imageUrl: giftForm.imageUrl.trim() || undefined,
            isActive: giftForm.isActive,
            sortOrder: giftForm.sortOrder,
          }),
        });
        showAlert('Подарок обновлён');
      } else {
        await api('/gifts/admin', {
          method: 'POST',
          body: JSON.stringify({
            name: giftForm.name.trim(),
            priceStars: price,
            description: giftForm.description.trim() || undefined,
            imageUrl: giftForm.imageUrl.trim() || undefined,
            isActive: giftForm.isActive,
            sortOrder: giftForm.sortOrder,
          }),
        });
        showAlert('Подарок создан');
      }
      closeGiftForm();
      await loadGifts();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setGiftSubmitting(false);
    }
  };

  const deleteGift = async (id: number) => {
    if (!confirm('Удалить подарок? Заказы с ним останутся в истории.')) return;
    try {
      await api(`/gifts/admin/${id}`, { method: 'DELETE' });
      showAlert('Подарок удалён');
      await loadGifts();
      if (giftEditId === id) closeGiftForm();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    }
  };

  const markGiftOrderSent = async (orderId: number) => {
    setGiftOrderSending(orderId);
    try {
      await api(`/gifts/admin/orders/${orderId}/sent`, {
        method: 'POST',
        body: JSON.stringify({ notifyUser: true }),
      });
      showAlert('Заказ отмечен как отправленный. Пользователь уведомлён.');
      await loadGiftOrders();
    } catch (e) {
      showAlert(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setGiftOrderSending(null);
    }
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <p className="error">{error}</p>
        <Link to="/">На главную</Link>
      </div>
    );
  }

  return (
    <>
      <header className="page-header">
        <h1>Админ-панель</h1>
        <p>
          <Link to="/">← На главную</Link>
        </p>
      </header>

      <section className="card">
        <h3>Задания</h3>
        <button type="button" onClick={openCreate} style={{ marginBottom: 12 }}>
          Создать задание
        </button>

        {tasks.length === 0 ? (
          <p style={{ margin: 0, opacity: 0.8 }}>Нет заданий</p>
        ) : (
          <ul className="tasks-list">
            {tasks.map((t) => (
              <li key={t.id}>
                <div style={{ marginBottom: 4 }}>
                  <strong>{t.title || t.type}</strong>
                  <span className="task-reward" style={{ marginLeft: 8 }}>
                    +{t.reward} ₽
                  </span>
                  {!t.isActive && (
                    <span style={{ marginLeft: 8, color: 'var(--tg-theme-hint-color)', fontSize: 12 }}>
                      (выкл)
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 8 }}>
                  Выполнено: {t.completionCount}
                  {t.completionLimit != null && ` / ${t.completionLimit}`}
                </div>
                <button
                  type="button"
                  className="secondary"
                  style={{ width: 'auto', padding: '8px 16px' }}
                  onClick={() => openEdit(t)}
                >
                  Изменить
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(createOpen || editId !== null) && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>{editId != null ? 'Редактировать задание' : 'Новое задание'}</h3>
          <select
            className="input"
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
          >
            {TASK_TYPES.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <input
            type="text"
            className="input"
            placeholder="Ссылка"
            value={form.link}
            onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
          />
          <input
            type="text"
            className="input"
            placeholder="Название (необязательно)"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <input
            type="number"
            className="input"
            placeholder="Награда (звёзды)"
            value={form.reward}
            onChange={(e) => setForm((f) => ({ ...f, reward: e.target.value }))}
            min={0}
            step={0.01}
          />
          <input
            type="number"
            className="input"
            placeholder="Лимит выполнений (пусто = без лимита)"
            value={form.completionLimit}
            onChange={(e) => setForm((f) => ({ ...f, completionLimit: e.target.value }))}
            min={0}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            <span>Активно</span>
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={editId != null ? submitEdit : submitCreate}
              disabled={submitting}
            >
              {submitting ? 'Сохранение...' : (editId != null ? 'Сохранить' : 'Создать')}
            </button>
            <button type="button" className="secondary" onClick={closeForm}>
              Отмена
            </button>
          </div>
        </div>
      )}

      <section className="card" style={{ marginTop: 24 }}>
        <h3>Посты новостей</h3>
        <p style={{ margin: '0 0 12px', fontSize: 12, opacity: 0.8 }}>
          Посты показываются на главной странице приложения. Укажите ссылку на картинку (URL).
        </p>
        <button type="button" onClick={openCreatePost} style={{ marginBottom: 12 }}>
          Создать пост
        </button>

        {posts.length === 0 ? (
          <p style={{ margin: 0, opacity: 0.8 }}>Нет постов</p>
        ) : (
          <ul className="tasks-list">
            {posts.map((p) => (
              <li key={p.id}>
                <div style={{ marginBottom: 4 }}>
                  <strong>{p.title}</strong>
                  {!p.isPublished && (
                    <span style={{ marginLeft: 8, color: 'var(--tg-theme-hint-color)', fontSize: 12 }}>
                      (черновик)
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 8 }}>
                  {p.badge} · {new Date(p.createdAt).toLocaleDateString('ru')}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="secondary"
                    style={{ width: 'auto', padding: '8px 16px' }}
                    onClick={() => openEditPost(p)}
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    style={{ width: 'auto', padding: '8px 16px', color: '#f87171' }}
                    onClick={() => deletePost(p.id)}
                  >
                    Удалить
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(postFormOpen || postEditId !== null) && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>{postEditId != null ? 'Редактировать пост' : 'Новый пост'}</h3>
          <input
            type="text"
            className="input"
            placeholder="Заголовок"
            value={postForm.title}
            onChange={(e) => setPostForm((f) => ({ ...f, title: e.target.value }))}
          />
          <textarea
            className="input"
            placeholder="Краткий текст (анонс)"
            value={postForm.excerpt}
            onChange={(e) => setPostForm((f) => ({ ...f, excerpt: e.target.value }))}
            rows={4}
            style={{ resize: 'vertical', minHeight: 80 }}
          />
          <div style={{ marginBottom: 12 }}>
            <input
              ref={postImageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              style={{ display: 'none' }}
              onChange={handlePostImageSelect}
            />
            <button
              type="button"
              className="secondary"
              style={{ width: 'auto', marginBottom: 8 }}
              onClick={() => postImageInputRef.current?.click()}
              disabled={imageUploading}
            >
              {imageUploading ? 'Загрузка...' : 'Загрузить картинку с устройства'}
            </button>
            <span style={{ marginLeft: 8, fontSize: 12, opacity: 0.8 }}>или вставьте ссылку ниже</span>
          </div>
          <input
            type="url"
            className="input"
            placeholder="Ссылка на картинку (URL)"
            value={postForm.imageUrl}
            onChange={(e) => setPostForm((f) => ({ ...f, imageUrl: e.target.value }))}
          />
          {postForm.imageUrl && (
            <div style={{ marginBottom: 12 }}>
              <img
                src={postForm.imageUrl}
                alt=""
                style={{ maxWidth: '100%', maxHeight: 120, objectFit: 'cover', borderRadius: 8 }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            </div>
          )}
          <select
            className="input"
            value={postForm.badge}
            onChange={(e) => setPostForm((f) => ({ ...f, badge: e.target.value }))}
          >
            <option value="Новость">Новость</option>
            <option value="Акция">Акция</option>
            <option value="Промо">Промо</option>
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <input
              type="checkbox"
              checked={postForm.isPublished}
              onChange={(e) => setPostForm((f) => ({ ...f, isPublished: e.target.checked }))}
            />
            <span>Опубликовать (показывать на главной)</span>
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={postEditId != null ? submitEditPost : submitCreatePost}
              disabled={postSubmitting}
            >
              {postSubmitting ? 'Сохранение...' : (postEditId != null ? 'Сохранить' : 'Создать')}
            </button>
            <button type="button" className="secondary" onClick={closePostForm}>
              Отмена
            </button>
          </div>
        </div>
      )}

      <section className="card" style={{ marginTop: 24 }}>
        <h3>Подарки (каталог)</h3>
        <p style={{ margin: '0 0 12px', fontSize: 12, opacity: 0.8 }}>
          Пользователи могут оплатить подарок звёздами. После оплаты отметьте заказ как «Отправлен» в блоке ниже — пользователю придёт уведомление в Telegram.
        </p>
        <button type="button" onClick={openCreateGift} style={{ marginBottom: 12 }}>
          Добавить подарок
        </button>
        {gifts.length === 0 ? (
          <p style={{ margin: 0, opacity: 0.8 }}>Нет подарков</p>
        ) : (
          <ul className="tasks-list">
            {gifts.map((g) => (
              <li key={g.id}>
                <div style={{ marginBottom: 4 }}>
                  <strong>{g.name}</strong>
                  <span className="task-reward" style={{ marginLeft: 8 }}>{g.priceStars} ⭐</span>
                  {!g.isActive && (
                    <span style={{ marginLeft: 8, color: 'var(--tg-theme-hint-color)', fontSize: 12 }}>(выкл)</span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="secondary" style={{ width: 'auto', padding: '8px 16px' }} onClick={() => openEditGift(g)}>
                    Изменить
                  </button>
                  <button type="button" className="secondary" style={{ width: 'auto', padding: '8px 16px', color: '#f87171' }} onClick={() => deleteGift(g.id)}>
                    Удалить
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(giftFormOpen || giftEditId !== null) && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>{giftEditId != null ? 'Редактировать подарок' : 'Новый подарок'}</h3>
          <input
            type="text"
            className="input"
            placeholder="Название"
            value={giftForm.name}
            onChange={(e) => setGiftForm((f) => ({ ...f, name: e.target.value }))}
          />
          <input
            type="number"
            className="input"
            placeholder="Цена (звёзды)"
            value={giftForm.priceStars}
            onChange={(e) => setGiftForm((f) => ({ ...f, priceStars: e.target.value }))}
            min={1}
            step={1}
          />
          <textarea
            className="input"
            placeholder="Описание (необязательно)"
            value={giftForm.description}
            onChange={(e) => setGiftForm((f) => ({ ...f, description: e.target.value }))}
            rows={2}
          />
          <input
            type="url"
            className="input"
            placeholder="Ссылка на картинку (необязательно)"
            value={giftForm.imageUrl}
            onChange={(e) => setGiftForm((f) => ({ ...f, imageUrl: e.target.value }))}
          />
          <input
            type="number"
            className="input"
            placeholder="Порядок сортировки"
            value={giftForm.sortOrder}
            onChange={(e) => setGiftForm((f) => ({ ...f, sortOrder: parseInt(e.target.value, 10) || 0 }))}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <input
              type="checkbox"
              checked={giftForm.isActive}
              onChange={(e) => setGiftForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            <span>Показывать в каталоге</span>
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={submitGift} disabled={giftSubmitting}>
              {giftSubmitting ? 'Сохранение...' : (giftEditId != null ? 'Сохранить' : 'Создать')}
            </button>
            <button type="button" className="secondary" onClick={closeGiftForm}>Отмена</button>
          </div>
        </div>
      )}

      <section className="card" style={{ marginTop: 24 }}>
        <h3>Заказы подарков</h3>
        <p style={{ margin: '0 0 12px', fontSize: 12, opacity: 0.8 }}>
          Отправьте подарок пользователю в Telegram, затем нажмите «Подарок отправлен» — пользователь получит уведомление.
        </p>
        <select
          className="input"
          value={giftOrderFilter}
          onChange={(e) => {
            const v = e.target.value as 'all' | 'pending' | 'sent';
            setGiftOrderFilter(v);
            loadGiftOrders(v);
          }}
          style={{ width: 'auto', marginBottom: 12 }}
        >
          <option value="pending">Ожидают отправки</option>
          <option value="sent">Отправленные</option>
          <option value="all">Все</option>
        </select>
        {giftOrders.length === 0 ? (
          <p style={{ margin: 0, opacity: 0.8 }}>Нет заказов</p>
        ) : (
          <ul className="tasks-list">
            {giftOrders.map((o) => (
              <li key={o.id}>
                <div style={{ marginBottom: 4 }}>
                  <strong>{o.gift?.name ?? 'Подарок'}</strong>
                  <span style={{ marginLeft: 8, opacity: 0.9 }}>
                    — {o.user?.firstName ?? o.user?.username ?? `ID ${o.userId}`} (tg: {o.recipientTelegramId ?? o.user?.telegramId})
                  </span>
                  {o.status === 'sent' && o.sentAt && (
                    <span style={{ marginLeft: 8, fontSize: 12, opacity: 0.8 }}>
                      Отправлен {new Date(o.sentAt).toLocaleString('ru')}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 6 }}>
                  Заказ #{o.id} · {new Date(o.createdAt).toLocaleString('ru')}
                </div>
                {o.status === 'pending' && (
                  <button
                    type="button"
                    disabled={giftOrderSending === o.id}
                    onClick={() => markGiftOrderSent(o.id)}
                  >
                    {giftOrderSending === o.id ? 'Отправка...' : 'Подарок отправлен'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" style={{ marginTop: 24 }}>
        <h3>Заявки на вывод</h3>
        <p style={{ margin: '0 0 12px', fontSize: 12, opacity: 0.8 }}>
          При новой заявке вы получаете сообщение в Telegram. Подтвердите вывод — пользователь получит уведомление.
        </p>
        <select
          className="input"
          value={withdrawFilter}
          onChange={(e) => {
            const v = e.target.value as 'pending' | 'approved' | 'rejected' | '';
            setWithdrawFilter(v);
            loadWithdrawRequests(v || undefined);
          }}
          style={{ width: 'auto', marginBottom: 12 }}
        >
          <option value="pending">Ожидают подтверждения</option>
          <option value="approved">Подтверждённые</option>
          <option value="rejected">Отклонённые</option>
          <option value="">Все</option>
        </select>
        {withdrawRequests.length === 0 ? (
          <p style={{ margin: 0, opacity: 0.8 }}>Нет заявок</p>
        ) : (
          <ul className="tasks-list">
            {withdrawRequests.map((w) => {
              const u = w.user;
              return (
                <li key={w.id}>
                  <div style={{ marginBottom: 4 }}>
                    <strong>#{w.id}</strong>
                    <span className="task-reward" style={{ marginLeft: 8 }}>{formatStars(parseFloat(w.amount))}</span>
                    <span style={{ marginLeft: 8, opacity: 0.9 }}>
                      — {u?.firstName ?? u?.username ?? `ID ${w.userId}`} (@{u?.username || '—'}, tg: {u?.telegramId})
                    </span>
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 6 }}>
                    Кошелёк: {w.wallet || 'не указан'} · {new Date(w.createdAt).toLocaleString('ru')}
                  </div>
                  {w.status === 'pending' && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        disabled={withdrawActionId === w.id}
                        onClick={() => approveWithdraw(w.id)}
                      >
                        {withdrawActionId === w.id ? 'Обработка...' : 'Подтвердить'}
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        style={{ color: '#f87171' }}
                        disabled={withdrawActionId === w.id}
                        onClick={() => rejectWithdraw(w.id)}
                      >
                        Отклонить
                      </button>
                    </div>
                  )}
                  {w.status !== 'pending' && w.processedAt && (
                    <span style={{ fontSize: 12, opacity: 0.7 }}>
                      {w.status === 'approved' ? '✓' : '✗'} {new Date(w.processedAt).toLocaleString('ru')}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
