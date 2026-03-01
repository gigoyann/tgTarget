# WebApp (фронт TG Target)

Отдельный фронтенд для Telegram Mini App: баланс, задания, история, вывод, реферальный код.

## Запуск

```bash
npm install
npm run dev
```

Откроется http://localhost:5173. Для работы через бота нужен HTTPS (см. **LOCAL_DEV.md** в корне проекта — запуск через ngrok без своего сервера).

## Настройка

Создайте `.env` в папке `webapp`:

```env
# URL бэкенда (NestJS)
VITE_API_URL=http://localhost:3000
```

При деплое или использовании ngrok подставьте сюда HTTPS-адрес бэкенда.

## Сборка

```bash
npm run build
```

Результат в `dist/` — можно выложить на любой хостинг (Vercel, Netlify, nginx).
