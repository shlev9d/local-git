# Контекст проекта «Карманный гид»

> Живой файл: продукт, договорённости, актуальные решения.  
> Слои и импорты — `.cursor/ARCHITECTURE.md` / rules. Не дублируй код и секреты.

## О проекте

**Карманный гид** — кабинет гида (CRUD экскурсий, запуск с QR) + экран посетителя по публичной ссылке.

- **Стек:** React + Vite + TypeScript + MUI + react-router-dom + Supabase (Auth + Postgres)
- **Архитектура:** FSD lite (`app` → `pages` → `widgets` → `features` → `entities` → `shared`)
- **Деплой:** Vercel ← GitHub `shlev9d/local-git` (`main`); env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- **Бэкенд:** Supabase `local-gid`. Домен только в Postgres (не localStorage)
- **Медиа:** черновик = data URL → Save → Storage `excursion-images` (WebP). Warm фото при открытии run

### Маршруты

- `/` → auth; `/cabinet` — список (+ одна active-сессия)
- `/cabinet/excursions/new` | `/:id` — редактор (в БД после Save)
- `/cabinet/excursions/:id/stats` (+ `/reviews`, `/chronology`, `/:runId`) — без live
- `/cabinet/runs/:runId` — гид; `/e/:runId` — visitor (live + 10 мин на отзыв)

### Сессия

Запуск → `excursion_runs` + экран гида; visitor по QR. Стоп → `stopped`. Realtime.  
Маяк `current_place_id`; у visitor — «К актуальной», меню свободно. Одна active-сессия на гида.  
Отзыв: 0–5 ×0.5, ≤500; unique(run, device). localStorage только: `gid.device_id`, `gid.review_ui.*`, Auth SDK.

## Модель

```ts
type Place = {
  title: string
  link: string // карта
  images: { link: string; title: string }[]
  description: string | null
  hints: string // только гид; HTML (b/i/u/mark) или plain text
  links: { id: number; title: string; link: string }[]
  sortOrder: number
}
```

## UI / UX

- Каркас `PageShell` / `PageLoading`: `100dvh`, header/footer вне скролла.
- Гид и visitor: общий слот футера на мобиле (`mobileRunFooterSx`, `py: 8`); FAB → Drawer.
- Время: `formatDateTime` / `formatDateTimeRange` / `formatDuration`.
- Длинные названия — `Typography noWrap` + `minWidth: 0`.
- Тема: Inter; controls 32/40/48, default `small`.

## Ограничения

1. `gid.device_id` / review UI — не защита от накрутки.
2. Visitor `/e` — RPC `get_visitor_session` / `get_visitor_run` (без `owner_id` в ответе). Гид — только свои. Smoke: `node --env-file=.env scripts/verify-visitor-rls.mjs`.
3. Нет Error Boundary / автотестов; Save не атомарный.
4. Period на stats режет только список запусков.

## Статус (2026-10-22)

К демо готовы ядро, layout, статистика, футер гид/visitor.  
На `local-gid` применены миграции `011` + `012` (RLS / slim visitor RPC).

**Дальше:**
- изменить лого приложения и название
- Error Boundary / тесты / atomic Save
- при необходимости — period на reviews/chronology; FormInput в auth/review

## История

### 2026-10-22
- RLS: гид только своё; visitor RPC (`011` + slim `012` на проде); удалены `getExcursionPublic*`; smoke `scripts/verify-visitor-rls.mjs`.
- Кабинет/гид API: фильтр `owner_id` на списках и мутациях.
- Подсказки гиду: rich-text (жирный / курсив / подчёркивание / фон) в редакторе и на экране гида.
- Футер гид/visitor унифицирован; noWrap названий; UI статистики; visitor review_ui cleanup; единый layout + warm медиа.

### 2026-10-21…09
- Редактор, тема, сессии/маяк, отзывы, Storage, Auth, FSD-старт.

---

Значимое → блоки выше + одна строка в историю. Смена слоёв → ещё `ARCHITECTURE.md`.
