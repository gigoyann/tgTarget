# Пошаговая настройка и запуск проекта TG Target

## Шаг 1. Установить необходимое ПО

### 1.1 Node.js
- Скачайте и установите **Node.js 18+** с [nodejs.org](https://nodejs.org/).
- В терминале проверьте:
  ```bash
  node -v
  npm -v
  ```

### 1.2 PostgreSQL
- Установите **PostgreSQL** с [postgresql.org](https://www.postgresql.org/download/) или через пакетный менеджер.
- Запомните пароль пользователя `postgres`, который задаёте при установке.

---

## Шаг 2. Создать базу данных

1. Откройте **pgAdmin** или подключитесь к PostgreSQL из командной строки:
   ```bash
   psql -U postgres
   ```
2. Создайте базу и (по желанию) пользователя:
   ```sql
   CREATE DATABASE tg_target;
   ```
3. Выйдите: `\q`

---

## Шаг 3. Настроить переменные окружения (.env)

1. В папке проекта уже есть файл **`.env`** (или скопируйте его из `.env.example`):
   ```bash
   copy .env.example .env
   ```
2. Откройте **`.env`** и заполните:

   | Переменная | Что указать |
   |------------|-------------|
   | `PORT` | Порт сервера (по умолчанию `3000`) |
   | `DB_HOST` | `localhost` |
   | `DB_PORT` | `5432` |
   | `DB_USERNAME` | `postgres` (или ваш пользователь) |
   | `DB_PASSWORD` | Пароль от PostgreSQL |
   | `DB_DATABASE` | `tg_target` |
   | `JWT_SECRET` | Любая длинная случайная строка (секрет для JWT) |
   | `TELEGRAM_BOT_TOKEN` | Токен бота от [@BotFather](https://t.me/BotFather) |
   | `WEBAPP_URL` | Пока можно оставить `https://your-domain.com` или для теста `http://localhost:5173` |
   | `ADMIN_TELEGRAM_IDS` | Ваш Telegram ID (число), чтобы быть админом |

**Как получить токен бота:**
- Напишите в Telegram [@BotFather](https://t.me/BotFather).
- Команда `/newbot` → придумайте имя и username бота.
- Скопируйте выданный токен в `TELEGRAM_BOT_TOKEN`.

**Как узнать свой Telegram ID:**
- Напишите боту [@userinfobot](https://t.me/userinfobot) — он пришлёт ваш ID. Впишите его в `ADMIN_TELEGRAM_IDS`.

---

## Шаг 4. Установить зависимости, применить миграции и запустить backend

1. Откройте терминал в папке проекта:
   ```bash
   cd "C:\Users\gigoy\OneDrive\Рабочий стол\tgTarget"
   ```

2. Установите зависимости:
   ```bash
   npm install
   ```

3. **Примените миграции** (создадут таблицы в БД):
   ```bash
   npm run migration:run
   ```

4. Запустите проект в режиме разработки:
   ```bash
   npm run start:dev
   ```

5. Должно появиться:
   - `Application is running on: http://localhost:3000`

5. Проверка API в браузере или через curl:
   - Откройте: `http://localhost:3000` — может быть пустая страница или 404, это нормально.
   - Эндпоинты: `http://localhost:3000/auth`, `http://localhost:3000/users/me` и т.д. (для `/users/me` нужен JWT).

---

## Шаг 5. Проверить бота в Telegram

1. Найдите вашего бота в Telegram по username.
2. Нажмите **Start** (/start).
3. Должно прийти приветствие и кнопка **«Открыть приложение»** (Web App).  
   Пока WebApp не настроен, по кнопке откроется тот URL, что указан в `WEBAPP_URL` в `.env`.

---

## Шаг 6. (По желанию) Запустить WebApp

Основной фронт для Mini App — папка **`webapp/`** (Vite + React). Запуск:
```bash
cd webapp
npm install
npm run dev
```
Откроется http://localhost:5173. В папке `webapp` создайте `.env` с `VITE_API_URL=http://localhost:3000` (или URL вашего бэкенда).

**Без своего сервера:** WebApp в Telegram открывается только по HTTPS. Чтобы тестировать локально, используйте туннель **ngrok** — пошагово описано в **LOCAL_DEV.md** (два туннеля: для фронта и для API, подстановка URL в `.env` и в BotFather).

**С сервером:** соберите фронт (`npm run build` в `webapp/`), выложите `webapp/dist/` на любой HTTPS-хостинг, укажите этот URL в `WEBAPP_URL` и в BotFather (Menu Button).

---

## Шаг 7. Создать первое задание (админ)

Если вы указали свой Telegram ID в `ADMIN_TELEGRAM_IDS`:

1. Получите JWT: откройте WebApp из бота (или позже настроите запрос из Postman с `initData`).
2. Либо создайте задание через API вручную:
   - **POST** `http://localhost:3000/auth`  
     Body: `{ "initData": "<ваш initData из WebApp>" }`  
     В ответ придёт `access_token`.
   - **POST** `http://localhost:3000/tasks/admin`  
     Headers: `Authorization: Bearer <access_token>`  
     Body (пример):
     ```json
     {
       "type": "click_link",
       "link": "https://example.com",
       "reward": 10,
       "completionLimit": 100,
       "isActive": true,
       "title": "Перейти по ссылке"
     }
     ```

Типы заданий: `view_channel`, `subscribe`, `click_link`.

---

## Краткая шпаргалка команд

| Действие | Команда |
|---------|--------|
| Установить зависимости | `npm install` |
| Запуск (режим разработки) | `npm run start:dev` |
| Сборка для продакшена | `npm run build` |
| Запуск продакшен-сборки | `npm run start:prod` |

---

## Частые проблемы

- **«connect ECONNREFUSED»** — PostgreSQL не запущен или неверные `DB_HOST`/`DB_PORT`/учётные данные в `.env`.
- **Бот не отвечает** — проверьте `TELEGRAM_BOT_TOKEN`, перезапустите `npm run start:dev`.
- **401 при запросе /users/me или /tasks** — запрос должен содержать заголовок `Authorization: Bearer <token>`, токен получают через **POST /auth** с валидным `initData` из Telegram WebApp.
- **Кнопка WebApp не открывается / ошибка** — убедитесь, что `WEBAPP_URL` в `.env` — это **HTTPS**-адрес (Telegram требует HTTPS для Mini App).

Подробнее про миграции (генерация, откат) — см. **MIGRATIONS.md**.

После выполнения шагов 1–5 проект уже запущен и бот работает; шаги 6–7 — по мере необходимости.
