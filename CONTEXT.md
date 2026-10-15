# Контекст проекта «Музы Зильбера»

> Живой файл. При значимых изменениях дополняй разделы «История изменений» и соответствующие блоки ниже.
> Не дублируй сюда весь код — только решения, структуру, договорённости и ссылки на файлы.

## О проекте

Авторская экскурсия / longread по историческому центру **Гродно** («Музы Зильбера») + кабинет экскурсовода.

- **Стек:** React + Vite + TypeScript + MUI + react-router-dom + Supabase (Auth + Postgres)
- **Архитектура:** FSD lite (`app` → `pages` → `widgets` → `features` → `entities` → `shared`)
- **Деплой:** Vercel (Hobby), репозиторий GitHub `shlev9d/local-git`
- **Бэкенд:** Supabase project `local-gid`
- **Источник данных экскурсий:** Postgres `excursions` (JSONB `places`); без авто-seed
- **Публичный запуск:** таблица `excursion_runs` — уникальная ссылка на каждый «Запустить»
- **Медиа:** пока data URL в `places` / файлы `public/icons` (Storage — следующий шаг)

Два контура в одном SPA:
- `/` → `/auth/login`; также `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`
- `/cabinet` — кабинет гида (свои экскурсии + список всех активных сессий на сервере)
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
public/icons/
supabase/migrations/   # 001 excursions + runs; 002 storage bucket
```

Aliases: `@app/*` … `@shared/*`. Импорты: `@layer/slice` или `@layer/slice/segment`.  
Каждый slice: `index.ts` + segment `ui|model|lib/index.ts`.  
См. [`.cursor/ARCHITECTURE.md`](.cursor/ARCHITECTURE.md).

## Кабинет экскурсовода

| Что | Значение |
|---|---|
| URL | `/auth/login` → `/cabinet` |
| Auth | Supabase Email (регистрация без confirm, сброс пароля) |
| Клиент | `@shared/api/supabase` → `@features/auth` |
| Сессия | Supabase Auth (SDK), не `musy.cabinet.session` |
| Экскурсии | Supabase `excursions` (owner = текущий user) |
| Запуск | `excursion_runs` → URL `/e/{runId}`, QR в кабинете |
| Seed | нет — пустая БД, контент вручную |

Модель:

```ts
type Excursion = {
  id: string
  title: string
  durationMinutes: number
  places: PlacesData
  updatedAt: string // ISO
}

type ExcursionRun = {
  id: string // публичный путь
  excursionId: string
  excursionTitle: string
  status: 'active' | 'stopped'
  startedAt: string
  endsAt: string
}
```

Редактор: название, общее время, CRUD точек.  
Фото: пока data URL (`upload-image` + compress).  
«Запустить» / «Остановить» + блок «Активные сессии на сервере». «Отзывы» — disabled.

## Модель данных (seed / Place)

Ключ объекта — **id места** (`"1"` … `"14"`).

```ts
type Place = {
  title: string              // название точки в меню и заголовке
  link: string               // URL Яндекс.Карт точки (кнопка «точка на карте»)
  images: { link: string; title: string }[]
  description: string | null // текст; null → не рендерить
  links: { id: number; title: string; link: string }[]  // полезные ссылки
}
```

### Точки маршрута (актуально)

| id | title | Яндекс.Карты | Картинки (файлы) |
|---|---|---|---|
| 1 | Гродненский областной драматический театр | [CXqwE8i5](https://yandex.by/maps/-/CXqwE8i5) | 1–4 (+ ссылки театра) |
| 2 | Давид Городенский | [CXqwiIYb](https://yandex.by/maps/-/CXqwiIYb) | — |
| 3 | Старый замок | [CXqwIYoV](https://yandex.by/maps/-/CXqwIYoV) | 5–7 (+ ссылки музея) |
| 4 | Новый замок | [CXqwI-Zf](https://yandex.by/maps/-/CXqwI-Zf) | 8–9 (+ ссылки музея) |
| 5 | Музей истории пожарной службы | [CXqwMN19](https://yandex.by/maps/-/CXqwMN19) | — |
| 6 | Гродненский государственный музей истории религии | [CXqwQEkE](https://yandex.by/maps/-/CXqwQEkE) | — |
| 7 | Фара Витовта | [CXqwQ0l8](https://yandex.by/maps/-/CXqwQ0l8) | 10 |
| 8 | Советская площадь | [CXqwU63a](https://yandex.by/maps/-/CXqwU63a) | 11 |
| 9 | Советская улица, 6 | [CXqwYE-O](https://yandex.by/maps/-/CXqwYE-O) | — |
| 10 | Аллея кино в Гродно | [CXqwYBOa](https://yandex.by/maps/-/CXqwYBOa) | — |
| 11 | Дворец вице-губернатора | [CXqw4A~5](https://yandex.by/maps/-/CXqw4A~5) | 12, 14 |
| 12 | Элиза Ожешко | [CXqwaOzu](https://yandex.by/maps/-/CXqwaOzu) | — |
| 13 | Зодчий Городницы | [CXqwaXJH](https://yandex.by/maps/-/CXqwaXJH) | 13 |
| 14 | В.И. Ленин | [CXqweNPa](https://yandex.by/maps/-/CXqweNPa) | — |

**Общий маршрут** (кнопка внизу меню):  
https://yandex.ru/maps/-/CXqJZHy-  
(константа `ROUTE_MAP_URL` в `widgets/side-menu`)

Полезные ссылки театра/музея лежат в `place.links` у точек 1, 3, 4.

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

- Промежуточные JSON: `title.json`, `images.json`, `route.json`
- Дубликат корневого `data.json` (seed: `entities/excursion/model/seed-data.json`)
- Исходные `.docx` (содержание и шпора)
- Шаблонный `public/icons.svg`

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

### 2026-10-15 — Экскурсии и публичные сессии в Supabase

- Таблицы `excursions` + `excursion_runs` (миграция `001_init.sql`); без seed.
- Кабинет: async CRUD; «Запустить» → уникальный `/e/{runId}`, `started_at` / `ends_at`.
- Visitor без auth + Realtime; список всех активных сессий в кабинете.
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
