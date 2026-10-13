# Архитектура — FSD lite

Продуктовые детали — в [`CONTEXT.md`](../CONTEXT.md).

## Сейчас

```
src/
  main.tsx
  app/                 # ThemeProvider, routes
  pages/               # login, cabinet-list, excursion-editor, visitor
  widgets/             # excursion-viewer, place-section, side-menu, run-qr-panel
  features/            # auth, start-excursion, upload-image
  entities/            # excursion, place
  shared/lib/          # compress-image
```

Aliases: `@app`, `@pages`, `@widgets`, `@features`, `@entities`, `@shared`.

Данные: `localStorage` (ключи без изменений). Seed: `entities/excursion/model/seed-data.json`.

## Слои

```
app → pages → widgets → features → entities → shared
```

Импорт только снизу вверх. Pages-first: не выносить без второго потребителя.

## Карта ответственности

| Slice | Ответственность |
|---|---|
| `entities/excursion` | CRUD, seed, running flag |
| `entities/place` | типы точки, сортировка, assetUrl |
| `features/auth` | демо-логин, RequireAuth |
| `features/start-excursion` | start/stop, visitorUrl |
| `features/upload-image` | файл → PlaceImage |
| `widgets/*` | longread UI, QR-панель |
| `pages/*` | экраны кабинета и visitor |
| `app` | тема и маршруты |

## Дальше (не в этой миграции)

- `shared/api` + Supabase
- отзывы, таймер, отдельный `entities/session` при необходимости
