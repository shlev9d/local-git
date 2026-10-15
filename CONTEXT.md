# Контекст проекта «Карманный гид»

> Живой файл. При значимых изменениях дополняй разделы «История изменений» и соответствующие блоки ниже.
> Не дублируй сюда весь код — только решения, структуру, договорённости и ссылки на файлы.

## О проекте

**Карманный гид** — кабинет гида (CRUD экскурсий, запуск с QR) + longread для посетителей по публичной ссылке.

- **Стек:** React + Vite + TypeScript + MUI + react-router-dom + Supabase (Auth + Postgres)
- **Архитектура:** FSD lite (`app` → `pages` → `widgets` → `features` → `entities` → `shared`)
- **Деплой:** Vercel (Hobby), репозиторий GitHub `shlev9d/local-git`
- **Бэкенд:** Supabase project `local-gid`
- **Источник данных:** Postgres — `excursions` → `places` → `place_images` / `place_links`; без авто-seed
- **Публичный запуск:** `excursion_runs` — уникальная ссылка `/e/{runId}` на каждый «Запустить»
- **Медиа:** в редакторе фото — data URL до «Сохранить»; затем upload в bucket `excursion-images`; в БД — публичный URL; лишнее чистится при save/удалении

Два контура в одном SPA:
- `/` → `/auth/login`; также `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`
- `/cabinet` — кабинет гида (свои экскурсии + список всех активных сессий на сервере)
- `/cabinet/excursions/new` — черновик новой экскурсии (в БД только после «Сохранить»)
- `/cabinet/excursions/:id` — редактор существующей
- `/e/:runId` — longread посетителя **без auth** (QR); доступен пока run `active` и `ends_at > now`

«Запустить» создаёт `excursion_runs` (`started_at`, `ends_at` = старт + duration), QR на `/e/{runId}`.  
«Остановить» → `status = stopped`. Visitor подписан на Realtime.  
Несколько гидов могут иметь параллельные активные сессии.  
Отзывы — пока не делаем.

## Репозиторий и деплой

| Что | Значение |
|---|---|
| GitHub | https://github.com/shlev9d/local-git |
| Ветка | `main` |
| Vercel | автодеплой при `git push` в `main` |
| Framework | Vite |
| Build | `npm run build` |
| Output | `dist` |
| Конфиг | `vercel.json` (SPA rewrite) |
| Env (Vercel + локально) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |

Локально:

```bash
npm run dev          # http://localhost:5173
npm run dev -- --host  # доступ с телефона в той же сети
npm run build
```

Для доступа с телефона вне LAN удобен туннель: `npx cloudflared tunnel --url http://localhost:5173`.

Git-автор для этого репо (локально): `shlev9d` / `shlev9d@gmail.com`.  
SSH-ключ для GitHub: `~/.ssh/id_ed25519_github` (комментарий `shlev9d@gmail.com`).

## Структура приложения (FSD-шаблон)

```
src/
  main.tsx             # @app/index
  app/                 # тема, маршруты
  pages/               # auth (login/register/…), cabinet-list, excursion-editor, visitor
  widgets/             # excursion-viewer, place-section, side-menu, run-qr-panel
  features/            # auth, upload-image
  entities/            # excursion, place
  shared/api/supabase  # единый клиент
  shared/lib/          # compress-image
public/                # favicon
supabase/migrations/   # 001 схема; 002 storage; 003 route_map_url
```

Aliases: `@app/*` … `@shared/*`. Импорты: `@layer/slice` или `@layer/slice/segment`.  
Каждый slice: `index.ts` + segment `ui|model|lib/index.ts`.  
См. [`.cursor/ARCHITECTURE.md`](.cursor/ARCHITECTURE.md).

## Кабинет

| Что | Значение |
|---|---|
| URL | `/auth/login` → `/cabinet` |
| Auth | Supabase Email (регистрация без confirm, сброс пароля) |
| Клиент | `@shared/api/supabase` → `@features/auth` |
| Сессия | Supabase Auth SDK (JWT в storage браузера — не наши ключи `musy.*`) |
| Экскурсии | Supabase `excursions` / `places` / … |
| Создание | черновик в редакторе; в БД/Storage — только после «Сохранить» |
| Удаление | из списка кабинета сразу (БД + папка Storage) |
| Запуск | `excursion_runs` → `/e/{runId}` |
| Seed / icons | удалены; контент только из БД / Storage |

Модель на клиенте:

```ts
type Place = {
  title: string
  link: string // карта
  images: { link: string; title: string }[] // после save = URL Storage; в черновике = data URL
  description: string | null
  links: { id: number; title: string; link: string }[]
  sortOrder: number
}
```

БД: `excursions` (`route_map_url` — общий маршрут) → `places` → `place_images` | `place_links`; `excursion_runs`.

## UI / UX договорённости

- Макет: longread + правое sticky-меню (на mobile — FAB → Drawer).
- Между секциями мест — MUI `Divider`.
- Якоря: `#place-{id}`, scroll-spy через `IntersectionObserver`.
- Пустые `images` / `links` и `description: null` не показывать.
- Клик по фото → fullscreen viewer (zoom колёсиком/кнопками, rotate 90°, pan при zoom > 1).
- `place.link` с `http(s)` открывается как есть; иначе раньше был fallback на Google Search (сейчас у всех Яндекс URL).
- Шрифты: Literata (заголовки) + Manrope (текст); не Inter/Roboto.
- Тема: холодный сине-серый + тёплый вторичный акцент; без «AI-фиолетового».

## Что сознательно убрано

- Seed: `seed-data.json`, `public/icons/*.jpg`, хардкод общего маршрута Яндекс
- localStorage для экскурсий / running / демо-сессии
- Промежуточные JSON/docx портфолио

## Правила агента и архитектура (нужное)

| Путь | Зачем |
|---|---|
| `CONTEXT.md` | продукт и история |
| `.cursor/ARCHITECTURE.md` | FSD-шаблон |
| `.cursor/rules/project-context.mdc` | always: читать CONTEXT |
| `.cursor/rules/fsd.mdc` | куда класть код |
| `.cursor/rules/typescript-react.mdc` | стиль TS/React |
| `.cursor/skills/fsd` | чеклист агента |
| `entities/*/README.md`, `features/auth/README.md` | примеры slice-доки |

## История изменений

### 2026-10-15 — Черновик до Save + создание без пустой записи

- «Создать» → `/cabinet/excursions/new` (`createLocalDraft`); в БД нет строки до Save.
- Правки в редакторе (текст, точки, ссылки, фото) применяются одним Save.
- Удаление экскурсии из кабинета — сразу (`removeExcursion` + Storage).

### 2026-10-15 — Фото в Storage только после «Сохранить»

- «Добавить» сжимает в data URL (черновик); `commitPendingImages` при save → bucket.
- Уход без save не оставляет файлов в Storage.
- Текст успеха: «Сохранено».

### 2026-10-15 — Поле «Общий маршрут»

- `excursions.route_map_url`; редактор + кнопка в SideMenu посетителя.
- Миграция: колонка в `001_init.sql`; для уже применённой схемы — `003_route_map.sql`.

### 2026-10-15 — Чистка Storage при удалении фото

- `saveExcursion` удаляет из bucket файлы, не вошедшие в сохранённые URL.
- `removeExcursion` чистит папку `{userId}/{excursionId}/` перед удалением строки.
- Хелперы: `@shared/lib/excursion-images`.

### 2026-10-15 — Переименование в «Карманный гид»

- Title / meta / README / auth shell / CONTEXT: бренд «Карманный гид».

### 2026-10-15 — Чистка seed и localStorage-данных

- Удалены `seed-data.json` и `public/icons/`.
- Убран хардкод `ROUTE_MAP_URL`; кнопка «Общий маршрут» только если передан URL.
- Доменные данные только в Supabase.

### 2026-10-15 — Фото в Supabase Storage

- Bucket `excursion-images` (`{userId}/{excursionId}/…`); upload при save.
- В БД — публичный URL.

### 2026-10-15 — Нормализованная схема экскурсий

- `excursions` → `places` → `place_images` / `place_links` + `excursion_runs`.
- Убран JSONB `places`; API собирает PlacesData на чтении/записи.
- Без seed; SQL в `001_init.sql` (с drop старых таблиц при повторном Run).

### 2026-10-15 — Экскурсии и публичные сессии в Supabase

- Кабинет: async CRUD; «Запустить» → `/e/{runId}`; visitor + Realtime.
- localStorage экскурсий / running убраны.

### 2026-10-15 — Supabase Auth (email)

- Подключён `@supabase/supabase-js`, клиент `@shared/api/supabase`.
- Кабинет: регистрация / вход / forgot+reset password.
- Confirm email отключён в Supabase (лимит писем Free); UI без ожидания письма.
- Auth-экраны собраны в `pages/auth`, URL `/auth/login` и т.д.
- Убран демо-логин `alisa`/`demo` и ключ `musy.cabinet.session`.
- Google OAuth и Postgres-экскурсии — отложены.
- Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (локально + Vercel Config).

### 2026-10-13 — чистка агентских доков

- Удалены дубли: `docs.mdc`, skill `code-colocation`, лишние slice README.
- Оставлен минимальный набор для FSD-шаблона.

### 2026-10-13 — FSD-шаблон (выравнивание)

- Segment public API (`ui|model|lib/index.ts`); aliases только `@layer/*`.
- Убран facade `features/start-excursion`; running + `visitorUrl` в entity.
- README на ключевых slices; ARCHITECTURE как эталон импортов.

### 2026-10-13 — миграция на FSD

- `src/` по слоям FSD; entity excursion/place; features auth, upload-image; widgets.
- Удалены `cabinet/`, `components/`, плоские App/types/utils/data.
- Ключи localStorage без изменений.

### 2026-10-13 — правила и skills под проект

- Cursor rules/skills под «Музы» (FSD lite, colocation, docs) в `.cursor/`.
- `.cursor/ARCHITECTURE.md`; чужие Nemesis/mall артефакты удалены.

### 2026-10-12 — кабинет экскурсовода (прототип)

- Добавлен `react-router-dom`: `/` visitor, `/cabinet/*` кабинет.
- Тестовый вход `alisa` / `demo`, список экскурсий, создание/редактирование в `localStorage`.
- Seed первой экскурсии из `data.json`; поле `durationMinutes` (общее время).
- Загрузка фото с ПК со сжатием в WebP/JPEG data URL (`compressImage.ts`).
- Visitor на данных кабинета: `/e/:id`.
- `/` — вход; «Запустить» → QR + флаг в localStorage; `/e/:id` только пока запущена.
- Отзывы и синхронизация между устройствами — отложены.

### 2026-10-09 — старт проекта

- Собраны данные из портфолио: подписи, фото `icons/`, маршрут из Google Maps → финальный `data.json`.
- Scaffold: Vite React-TS + MUI, компоненты longread, тема, `vercel.json`.
- ImageViewer: зум / поворот / pan.
- Деплой: GitHub `shlev9d/local-git` + Vercel.
- Общий маршрут → Яндекс.Карты.
- Точки меню: названия достопримечательностей + ссылки Яндекс.Карт; картинки перегруппированы под места.
- Создан этот файл `CONTEXT.md` + правило Cursor `alwaysApply`.

---

## Как дополнять этот файл

1. После фичи / смены данных / деплоя — короткая запись в **История изменений** (дата + суть).
2. Если менялась схема данных или список точек — обнови таблицы выше.
3. Не пиши сюда секреты (токены, пароли).
