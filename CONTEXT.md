# Контекст проекта «Карманный гид»

> Живой файл: продукт, договорённости, актуальные решения.  
> Слои и импорты — `.cursor/ARCHITECTURE.md` / rules. Не дублируй код и секреты.

## О проекте

**Карманный гид** — кабинет гида (CRUD экскурсий, запуск с QR) + экран посетителя по публичной ссылке.

- **Стек:** React + Vite + TypeScript + MUI + react-router-dom + Supabase (Auth + Postgres + Storage)
- **Архитектура:** FSD lite (`app` → `pages` → `widgets` → `features` → `entities` → `shared`)
- **Деплой:** Vercel ← GitHub `shlev9d/local-git` (`main`); env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- **Бэкенд:** Supabase `local-gid`. Домен только в Postgres (не localStorage)
- **Медиа:** черновик = data URL → Save → Storage `excursion-images` (WebP). Warm фото при открытии run

### Маршруты

- `/` → кабинет (если сессия) или login; `/cabinet` — список (+ одна active-сессия), только с Auth
- `/cabinet/excursions/new` | `/:id` — редактор (в БД после Save)
- `/cabinet/excursions/:id/stats` (+ `/reviews`, `/chronology`, `/:runId`) — без live
- `/cabinet/runs/:runId` — гид; `/e/:runId` — visitor (live + 10 мин на отзыв)

### Сессия

Запуск → `excursion_runs` + экран гида; visitor по QR. Стоп → `stopped`.  
Маяк `current_place_id`; у visitor — «К актуальной», меню свободно. Одна active-сессия на гида.  
Гид: Realtime по своему run. Visitor: RPC `get_visitor_session` / poll `get_visitor_run` ~2.5 с (не enumerate таблиц).  
Poll: сетевые ошибки не сбрасывают UI; «сессия кончилась» — только после 2× успешного `null` подряд. Загрузка `/e` ждёт готовности Auth (без гонки с `signOut`).  
Отзыв: 0–5 ×0.5, ≤500; unique(run, device). localStorage только: `gid.device_id`, `gid.review_ui.*`, Auth SDK.

### Доступ к данным

- Кабинет / API гида: только свои экскурсии и запуски (`owner_id` + RLS).
- Visitor: контент только по известному `run_id` через RPC; подсказки (`place_hints`) — только владельцу.
- Миграции на проде: `011_lock_guide_own_visitor_rpc`, `012_slim_visitor_rpc`.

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

- Каркас `PageShell` / `PageLoading`: `100dvh`, header/footer вне скролла; скролл на всю ширину (боковые поля тоже), `maxWidth` только у контента (`contentRef` — для программного скролла).
- Гид и visitor: общий слот футера на мобиле (`mobileRunFooterSx`, `py: 8`); FAB → Drawer.
- Сетка просмотра: `SideMenuLayout` с `minmax(0,1fr)` + `max-width` у фото — без горизонтального скролла от широких img.
- Редактор: «Добавить точку» внизу списка; новая точка открывается и скроллится в зону видимости (Collapse без анимации на один кадр).
- Подсказки гиду: rich-text в редакторе (`RichTextInput`) и на экране гида (`RichTextView`).
- Время: `formatDateTime` / `formatDateTimeRange` / `formatDuration`.
- Длинные названия в списках/меню — `Typography noWrap` + `minWidth: 0`; подписи к фото — перенос (без `noWrap`).
- Тема: Inter; controls 32/40/48, default `small`.

## Ограничения

1. `gid.device_id` / review UI — не защита от накрутки.
2. Знание UUID run = доступ visitor на время live/окна отзыва (QR и есть секрет).
3. Storage `excursion-images` — public read по URL.
4. Нет автотестов; Save не атомарный. Route errorElement + 404 есть.
5. Period на stats режет только список запусков.
6. Visitor без Realtime — маяк/стоп с задержкой ~poll; при необходимости — реже poll / Realtime / rate limit RPC.

## Статус (2026-10-23)

К демо готовы: ядро, layout (full-bleed scroll, mobile без бокового скролла), статистика, футер гид/visitor, rich-text подсказки, изоляция данных (RLS + RPC), устойчивый visitor-poll, UX добавления точек в редакторе.  
Прод-БД `local-gid`: миграции `011`/`012` применены; для демо оставлен рабочий аккаунт гида.

**Дальше (приоритет):**
1. Лого и название приложения
2. Atomic Save
3. По необходимости: period на reviews/chronology; FormInput в auth/review; Realtime или умнее poll у visitor

## История

### 2026-10-28
- Нейминг: `AuthProvider`/`useAuth` в `auth-provider`; пути — nested `paths.*` вместо `*Urls`.
- `createBrowserRouter` + RouteObject; `errorElement` / 404; typed `statsQuery` в location.state stats.
- Routing: `AppRoute` + guards; login → `state.from`; stats back через `statsListBackUrl`.
- Маршруты по файлам (`auth` / `cabinet` / `visitor` / `legacy`); `/` учитывает сессию.

### 2026-10-23
- Visitor mid-session: poll не сбрасывает UI на сетевой ошибке; «недоступна» только после 2× `null`; загрузка ждёт Auth.
- Редактор: кнопка «Добавить точку» внизу + скролл к новой карточке без дёрганья Collapse.
- PageShell: скролл на всю ширину viewport; `maxWidth` у header/content/footer.
- Mobile viewer: grid/`img` не раздувают ширину; подписи фото без `noWrap`.

### 2026-10-22
- RLS: гид только своё; visitor — slim RPC по `run_id` (`011`/`012`); кабинетный API с фильтром `owner_id`.
- Подсказки гиду: rich-text (жирный / курсив / подчёркивание / фон).
- Футер гид/visitor; noWrap названий; UI статистики; review_ui cleanup; layout + warm медиа.

### 2026-10-21…09
- Редактор, тема, сессии/маяк, отзывы, Storage, Auth, FSD-старт.

---

Значимое → блоки выше + одна строка в историю. Смена слоёв → ещё `ARCHITECTURE.md`.
