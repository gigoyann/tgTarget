# Миграции TypeORM

Схема БД управляется только миграциями (`synchronize` отключён).

## Команды

Из корня проекта (обязательно заполненный `.env` с доступом к БД):

| Действие | Команда |
|----------|--------|
| **Сгенерировать миграцию** по изменениям в entity | `npm run migration:generate` |
| **Создать пустую миграцию** (написать вручную) | `npm run migration:create -- src/migrations/ИмяМиграции` |
| **Применить все миграции** | `npm run migration:run` |
| **Откатить последнюю миграцию** | `npm run migration:revert` |

При генерации создаётся файл в `src/migrations/` с именем вида `1730123456789-Generated.ts`. Своё имя можно задать так: `npm run migration:generate -- src/migrations/AddUserEmail`.

## Первый запуск проекта

1. Создайте базу: `CREATE DATABASE tg_target;`
2. Примените миграции:
   ```bash
   npm run migration:run
   ```
3. Запустите приложение:
   ```bash
   npm run start:dev
   ```

## Добавление новых изменений в схему

1. Меняете entity (например, добавляете поле в `User`).
2. Генерируете миграцию:
   ```bash
   npm run migration:generate
   ```
3. Проверяете сгенерированный файл в `src/migrations/`.
4. Применяете:
   ```bash
   npm run migration:run
   ```

## Важно

- Перед `migration:generate` приложение не должно менять схему через `synchronize` (у нас уже отключено).
- Для генерации TypeORM сравнивает текущую БД с entity; БД должна быть доступна (запущен PostgreSQL, верные данные в `.env`).
