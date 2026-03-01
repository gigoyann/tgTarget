# TG Target — Telegram-бот с WebApp для заработка на рекламе

## Структура проекта

```
tgTarget/
├── src/
│   ├── main.ts                 # Точка входа
│   ├── app.module.ts
│   ├── config/
│   │   └── typeorm.config.ts   # Конфиг PostgreSQL
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── auth.service.ts     # Логин по Telegram initData, JWT
│   │   ├── auth.controller.ts  # POST /auth
│   │   ├── telegram-init-data.util.ts  # Проверка initData
│   │   ├── jwt.strategy.ts
│   │   ├── jwt-auth.guard.ts
│   │   ├── admin.guard.ts
│   │   ├── current-user.decorator.ts
│   │   └── dto/
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── users.service.ts    # CRUD, баланс, рефералы, completedTasks (jsonb)
│   │   ├── users.controller.ts # GET /users/me
│   │   ├── entities/
│   │   │   └── user.entity.ts
│   │   └── dto/
│   ├── tasks/
│   │   ├── tasks.module.ts
│   │   ├── tasks.service.ts    # Создание заданий, complete с начислением
│   │   ├── tasks.controller.ts # GET /tasks, POST /tasks/complete
│   │   ├── tasks-admin.controller.ts # POST/PUT /tasks/admin (админ)
│   │   ├── entities/
│   │   │   └── task.entity.ts
│   │   └── dto/
│   ├── withdraw/
│   │   ├── withdraw.module.ts
│   │   ├── withdraw.service.ts
│   │   ├── withdraw.controller.ts  # POST /withdraw
│   │   └── dto/
│   └── telegram/
│       ├── telegram.module.ts
│       └── telegram.service.ts     # Telegraf, кнопка WebApp
├── webapp-example/             # Пример Mini App (HTML + JS)
│   ├── index.html
│   └── app.js
├── deploy/
│   └── nginx.conf.example
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## Запуск

1. Скопировать `.env.example` в `.env`, задать `TELEGRAM_BOT_TOKEN`, `JWT_SECRET`, `DB_*`, `WEBAPP_URL`, `ADMIN_TELEGRAM_IDS`.
2. PostgreSQL должен быть запущен, база создана.
3. `npm install && npm run start:dev`.
4. WebApp: развернуть содержимое `webapp-example/` на HTTPS-домене и указать этот URL в BotFather (Menu Button / Web App).

## API

| Метод | Путь | Описание |
|-------|------|----------|
| POST | /auth | Тело: `{ "initData": "..." }`. Возвращает `{ "access_token": "..." }`. |
| GET | /users/me | JWT. Профиль, баланс, история заданий, реферальный код. |
| GET | /tasks | JWT. Список доступных заданий. |
| POST | /tasks/complete | JWT. Тело: `{ "taskId": number }`. Начисление награды. |
| POST | /withdraw | JWT. Тело: `{ "amount": number, "wallet?": string }`. |
| POST | /tasks/admin | JWT + Admin. Создание задания (CreateTaskDto). |
| PUT | /tasks/admin/:id | JWT + Admin. Обновление задания. |

## Безопасность

- **Telegram initData**: проверка подписи и срока действия в `telegram-init-data.util.ts`.
- **Повторное выполнение**: в `TasksService.completeTask` проверяется `hasCompletedTask`.
- **Лимит заданий**: проверка `completionLimit` перед начислением.

## Деплой (nginx)

См. `deploy/nginx.conf.example`: проксирование на NestJS (порт 3000), при необходимости отдельный server для статики WebApp.
