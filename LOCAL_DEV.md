# Запуск без своего сервера (локально + ngrok)

Telegram Mini App открывается только по **HTTPS**. Чтобы тестировать WebApp без аренды сервера, можно поднять всё локально и выдать в интернет через **ngrok** (бесплатный туннель).

## Что понадобится

- [ngrok](https://ngrok.com/) — зарегистрируйтесь и установите (или `npm install -g ngrok`).

## Шаг 1. Запустить бэкенд и фронт локально

**Терминал 1 — бэкенд (NestJS):**
```bash
cd "путь/к/tgTarget"
npm run migration:run
npm run start:dev
```

**Терминал 2 — фронт (WebApp):**
```bash
cd "путь/к/tgTarget/webapp"
npm install
npm run dev
```

Проверьте: в браузере `http://localhost:5173` открывается интерфейс (без Telegram он покажет «Откройте приложение из Telegram» — это нормально).

## Шаг 2. Поднять туннели ngrok

Нужны **два** туннеля: один для фронта, один для API.

**Терминал 3 — туннель для фронта (порт 5173):**
```bash
ngrok http 5173
```
В выводе будет строка вида `Forwarding  https://xxxx-xx-xx-xx-xx.ngrok-free.app -> http://localhost:5173`.  
Скопируйте этот **https-**адрес — это URL WebApp (например `https://abc123.ngrok-free.app`).

**Терминал 4 — туннель для бэкенда (порт 3000):**
```bash
ngrok http 3000
```
Скопируйте **https-**адрес бэкенда (например `https://def456.ngrok-free.app`).

## Шаг 3. Настроить окружение

**В корне проекта (tgTarget) в `.env`:**
```env
WEBAPP_URL=https://abc123.ngrok-free.app
```
(подставьте ваш URL фронта из шага 2)

**В папке webapp создайте `.env`:**
```env
VITE_API_URL=https://def456.ngrok-free.app
```
(подставьте URL бэкенда из шага 2)

Перезапустите **бэкенд** (терминал 1: Ctrl+C и снова `npm run start:dev`).  
Перезапустите **фронт** (терминал 2: Ctrl+C и снова `npm run dev`).

## Шаг 4. Указать WebApp в боте

1. Откройте [@BotFather](https://t.me/BotFather).
2. Команда `/mybots` → выберите бота → **Bot Settings** → **Menu Button** → **Configure menu button**.
3. Укажите URL: **https://abc123.ngrok-free.app** (ваш URL фронта из ngrok).

## Шаг 5. Проверить в Telegram

Откройте бота в Telegram → нажмите меню или кнопку «Открыть приложение». Должен открыться ваш WebApp по ngrok-ссылке (HTTPS), запросы пойдут на бэкенд через второй туннель.

---

## Важно

- **Бесплатный ngrok** при каждом новом запуске даёт новые адреса. После каждого перезапуска ngrok нужно заново прописать URL в `.env` и в BotFather (Menu Button).
- Если оставите ngrok запущенным, адреса сохраняются в течение сессии.
- Для постоянного использования без «прыгающих» ссылок нужен платный ngrok (фиксированный домен) или свой сервер с HTTPS.

## Альтернатива ngrok

Можно использовать [localtunnel](https://localtunnel.github.io/www/) или [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/). Идея та же: туннель с локальной машины в интернет по HTTPS.
