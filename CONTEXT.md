# Контекст проекта «Карманный гид»

> Живой файл. При значимых изменениях дополняй разделы «История изменений» и соответствующие блоки ниже.
> Не дублируй сюда весь код — только решения, структуру, договорённости и ссылки на файлы.

## О проекте

**Карманный гид** — кабинет гида (CRUD экскурсий, запуск с QR) + экран посетителя по публичной ссылке (одна точка за раз, меню маршрута).

- **Стек:** React + Vite + TypeScript + MUI + react-router-dom + Supabase (Auth + Postgres)
- **Архитектура:** FSD lite (`app` → `pages` → `widgets` → `features` → `entities` → `shared`)
- **Деплой:** Vercel (Hobby), репозиторий GitHub `shlev9d/local-git`
- **Бэкенд:** Supabase project `local-gid`
- **Источник данных:** Postgres — `excursions` → `places` → `place_images` / `place_links`; без авто-seed
- **Публичный запуск:** `excursion_runs` — уникальная ссылка `/e/{runId}` на каждый «Запустить»
- **Медиа:** в редакторе фото — data URL до «Сохранить»; затем upload в bucket `excursion-images` (WebP, max ~1080px); `cacheControl` = длительность экскурсии + 10 мин отзыва + 5 мин запас (clamp 30 мин…3 ч); в БД — публичный URL; лишнее чистится при save/удалении. На visitor/guide: лоадер «Загрузка экскурсии…» ждёт JSON + фото текущей точки, остальные греются в фоне (`warmExcursionImages`)

Два контура в одном SPA:
- `/` → `/auth/login`; также `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`
- `/cabinet` — кабинет гида (свои экскурсии + одна активная сессия)
- `/cabinet/excursions/new` — черновик новой экскурсии (в БД только после «Сохранить»)
- `/cabinet/excursions/:id` — редактор существующей
- `/cabinet/excursions/:id/stats` — статистика (посетители, отзывы, таймлайны); `/reports` → redirect
- `/cabinet/runs/:runId` — экран гида (подсказки, меню, QR fullscreen, таймер)
- `/e/:runId` — экран посетителя **без auth** (QR); live + 10 мин после стопа/истечения (для отзыва)

«Запустить» создаёт `excursion_runs` и открывает экран гида; посетители — `/e/{runId}`.  
«Остановить» → `status = stopped` (с экрана гида или из списка). Visitor/гид подписаны на Realtime.  
Актуальная точка группы: `excursion_runs.current_place_id` (гид); у visitor — подсветка в меню + «К актуальной» внизу; просмотр меню свободный.  
Подсказки гида — таблица `place_hints` (только владелец по RLS); visitor/anon не читают.  
У гида одновременно не больше одной active-сессии (`excursion_runs`); разные гиды независимы. В кабинете при live показывается только запущенная экскурсия.  
Отзывы: 0–5 ×0.5, текст ≤500; только после посещения (live → `excursion_run_visitors`); unique(run, device); окно 10 мин после конца (без контента точек). «Отправить» / «Не сейчас» → `gid.review_ui.{runId}` в localStorage, чтобы после reload не показывать форму снова.  
Уникальные посетители: `gid.device_id` → `excursion_run_visitors` (только пока live).  
Допустимые ключи localStorage: `gid.device_id`, `gid.review_ui.*` (+ сессия Auth SDK). Домен экскурсий/runs — только Supabase.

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
  app/                 # ThemeProvider, маршруты
  pages/               # auth, cabinet-list, excursion-editor, excursion-stats, guide-run, visitor
  widgets/             # excursion-viewer, place-section, side-menu, run-qr-panel, run-timeline-report
  features/            # auth, upload-image, submit-review (+ lib UI-состояния отзыва)
  entities/            # excursion, place
  shared/api/supabase  # единый клиент
  shared/config/theme  # MUI theme (palette / sizes / components)
  shared/lib/          # compress-image, preload-images, excursion-images, device-id, hide-scrollbar, disable-page-zoom, history-overlay
  shared/ui/           # form-input, form-select
public/                # favicon
supabase/migrations/   # 001…010 (+ one active run per owner)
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
| Редактор | accordion-точки; FormInput/FormSelect; fixed footer Save/Cancel |
| Удаление | из списка кабинета сразу (БД + папка Storage) |
| Запуск | `excursion_runs` → экран гида `/cabinet/runs/:runId`; visitor `/e/{runId}` |
| Seed / icons | удалены; контент только из БД / Storage |

Модель на клиенте:

```ts
type Place = {
  title: string
  link: string // карта
  images: { link: string; title: string }[] // после save = URL Storage; в черновике = data URL
  description: string | null
  hints: string // только гид
  links: { id: number; title: string; link: string }[]
  sortOrder: number
}
```

БД: `excursions` → `places` → `place_images` | `place_links` | `place_hints`; `excursion_runs` → events / visitors / reviews.

## UI / UX договорённости

- Не longread: на экране одна активная точка; меню переключает контент (visitor и гид).
- Каркас visitor/гид: `100dvh`, название точки (или шапка гида) над скроллом, контент скроллится без видимой полосы (`@shared/lib/hide-scrollbar`), низ — действия.
- Меню: desktop — sticky сайдбар; mobile — FAB(ы) справа внизу → Drawer. У visitor рядом с бургером — карта текущей точки; у гида — «Фото точки» (если есть images) + QR. В сайдбаре/drawer visitor: «Точка на карте» (+ «Общий маршрут», если задан `route_map_url`).
- Visitor: «К актуальной точке» в нижнем Stack только если смотрит не маяк; у гида там же «Дальше» / «Завершить» или «К актуальной».
- Режим планшета гида: FAB/кнопка «Фото точки» открывает fullscreen галерею `active.place.images` с 1-го кадра (те же зум/свайп, что у visitor).
- `PlaceSection` — только контент точки (фото, описание, ссылки); заголовок «Точка N - …» рисует viewer/гид снаружи.
- Пустые `images` / `links` и `description: null` не показывать.
- Клик по фото → fullscreen viewer (pinch, zoom, rotate, pan при zoom > 1); double-tap — зум к точке / сброс; при scale=1 — свайп с follow-finger / ←→ / стрелки между кадрами (при зуме листание выкл.); prefetch соседних кадров; зум только картинки, не страницы.
- Системный pinch/double-tap zoom страницы отключён (viewport + touch-action + Safari gesture*); осознанный trade-off a11y ради UX на телефоне; зум контента — в ImageViewer.
- `overscrollBehavior: none` на body — меньше rubber-band / pull-to-refresh на visitor/гид.
- Оверлеи (фото, mobile-меню, QR, диалог отзыва) → `useHistoryOverlay` (merge `history.state` RR); «назад» закрывает верхний слой. Перед QR/галереей/отзывом mobile-меню закрывается (стек глубины 1). Unmount без `history.back()` — не откатываем navigate.
- `enableStayInApp`: если оверлеев нет, «назад» не уходит на referrer — остаёмся на текущем экране (запасной `pushState`).
- `place.link` с `http(s)` открывается как есть; иначе fallback на Google Maps search (в данных обычно Яндекс URL).
- Шрифт: один — Inter (текст и заголовки).
- Тема: холодный сине-серый + тёплый вторичный акцент; без «AI-фиолетового».
- Размеры control (Button / Input / IconButton / Chip / Toggle / Fab): `small` 32px, `medium` 40px, `large` 48px; по умолчанию `small`.
- Формы кабинета: `@shared/ui/form-input` / `form-select` (FormLabel + control; `useId`, `required` на input); auth/review пока на TextField.
- Редактор экскурсии: точки в accordion (одна раскрыта); в summary — название, Select позиции в очереди, удаление; минимум одна точка; полезные ссылки — список / режим правки; Save/Cancel — fixed footer (`safe-area-inset-bottom`); submit формы.

## Что сознательно убрано

- Seed: `seed-data.json`, `public/icons/*.jpg`, хардкод общего маршрута Яндекс
- localStorage для домена (экскурсии / running / демо-сессии) — не путать с `gid.device_id` / `gid.review_ui.*`
- Промежуточные JSON/docx портфолио
- Шапка «Авторская экскурсия» + title/subtitle в `ExcursionViewer` (остались название точки и контент)

## Известные ограничения (простым языком)

**Уже закрыто:** подсказки гида не торчат в публичном API; в кабинете видны только свои запуски.

Что ещё слабее, чем хотелось бы для «открытого интернета»:

1. **Отзывы и «уникальные посетители»** — device и UI «уже ответил» живут в браузере (`gid.device_id`, `gid.review_ui.*`). Другой телефон / инкогнито / очистка = новый человек и снова форма (повторный insert в БД всё равно режется unique). Для своих групп ок; от накрутки не защищает.
2. **Залогиненный гид теоретически может узнать чужие live-сессии** через API (не через кабинет). Нужно, чтобы под логином открывался чужой `/e/:runId` как visitor. Кабинет чужих не показывает.
3. **Нет автотестов** — поломку окон live / 10 мин на отзыв / RLS ловят только руками.
4. **«Сохранить» экскурсию** — при обрыве сети часть точек/фото может записаться, часть нет (нет одной транзакции).
5. **Падение одного экрана** может унести всё приложение (нет Error Boundary).

Для демо и soft launch с знакомыми гидами пункты 1–2 обычно приемлемы. Перед массовым публичным QR важнее 1 и 3.

## Статус и что дальше

Обновлено: **2026-10-22**. Ядро готово к демо со знакомыми; дальше — полировка.

### Сделано (можно опираться)

- Кабинет, редактор, запуск/стоп, одна active-сессия на гида
- Гид: подсказки, меню, QR, «Фото точки» (режим планшета), «Дальше» / маяк группы
- Visitor: одна точка, меню, «К актуальной», карта точки (FAB + меню)
- Общий каркас visitor/гид (`100dvh`, шапка над скроллом, скрытая полоса, низ — действия)
- Отзывы + окно 10 мин; после «Отправить»/«Не сейчас» reload не показывает форму снова
- Статистика, фото в Storage, зум/pinch + свайп между кадрами в fullscreen
- Тема Inter, формы в редакторе; сборка ок

### Ещё не сделано

| Приоритет | Что | Зачем |
|---|---|---|
| 1 | UI кабинета под тот же стиль | Единый вид продукта |
| 2 | Картинки легче / плавнее грузятся | Сеть на улице |
| 3 | По желанию: auth/review → FormInput | Единые формы |
| 4 | Перед массовым QR: тесты live/отзыв, Error Boundary, аккуратнее Save | Спокойнее «на улицу» |

Ограничения 1–2 выше (device в браузере, чужие live через API) для своих групп обычно ок.

### План шагов

1. Закоммитить / задеплоить текущие правки visitor-гид UX + отзыв после reload  
2. Ручной прогон: запуск → visitor → смена точки → стоп → отзыв → reload  
3. UI кабинета  
4. Улучшение загрузки картинок — ✅ сжатие + warm/preload (старые фото в Storage без пересохранения остаются прежними)  
5. По необходимости: автотесты / Error Boundary / надёжнее Save  

### Старые пункты бэклога (для истории)

- UI + шрифт — ⏳ кабинет ещё; остальное в основном ✅  
- Картинки зум + свайп — ✅; режим планшета гида — ✅  
- Маяк visitor — ✅  
- Лёгкие картинки — ✅ WebP ~1080 / quality 0.68 + фоновый warm  
- Планшет гида — ❌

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

### 2026-10-22 — Режим планшета + свайп галереи

- Гид: кнопка «Фото точки» рядом с QR (FAB / сайдбар) → fullscreen `ImageViewer` по `active.place.images` с 1-го кадра.
- `ImageViewer`: список кадров, свайп follow-finger + rubber-edge при scale=1, ←/→ и стрелки только без зума, prefetch ±1, счётчик `n / N`.
- Visitor получает тот же листатель через `ImageGallery`; отступ нижних действий под FAB пересчитан.

### 2026-10-22 — Stay-in-app на пустом «назад»

- `enableStayInApp` из App: стартовый `pushState` + при popstate без оверлеев снова push — не уходим на referrer.

### 2026-10-22 — Быстрее фото: сжатие + фоновый warm

- Upload: max сторона **1080**, WebP/JPEG quality **0.68**; `cacheControl` от `durationMinutes` (+ отзыв 10 мин + 5 мин, clamp 30 мин…3 ч) — `imageCacheControlSeconds`.
- `@shared/lib/preload-images` + `warmExcursionImages` в `@entities/place/lib`: ждём фото приоритетной точки (timeout 8 с), остальное — фон по маршруту.
- Visitor / guide-run: лоадер «Загрузка экскурсии…» (JSON + warm фото текущей точки); при смене точки — догрев.
- Галерея: первое фото `eager` + `fetchPriority=high`.
- Уже залитые в Storage файлы не пережимаются сами — только новые save.

### 2026-10-22 — History-overlay: RR-safe + стек глубины 1

- `pushState` мержит `history.state` (idx/key/usr React Router); unmount только снимает со JS-стека.
- popstate при пустом стеке — stay-in-app (раньше no-op).
- Отложенный push, если в том же тике был UI-close (`ignorePop` + меню → отзыв/QR).
- SideMenu: перед QR и кликом footer (отзыв) закрывает Drawer.
- A11y зума / overscroll — сознательно (см. UI/UX).

### 2026-10-22 — Свайп/назад закрывает оверлеи

- `@shared/lib/history-overlay` — стек + `pushState`; popstate → `onClose` верхнего слоя.
- Подключено: ImageViewer, SideMenu Drawer, QrFullscreenDialog, диалог отзыва на visitor.

### 2026-10-22 — Без зума страницы (только фото)

- Viewport: `maximum-scale=1`, `user-scalable=no`; `touch-action: manipulation` на html/body; `overscrollBehavior: none`.
- Safari: `gesturestart/change/end` → `preventDefault` (`@shared/lib/disable-page-zoom`).
- Pinch/zoom по-прежнему только в fullscreen ImageViewer (`touchAction: none` + свой жест).
- A11y: системный зум UI отключён сознательно (мобильный сценарий экскурсии).

### 2026-10-21 — Pinch-zoom в ImageViewer

- Fullscreen фото: pinch двумя пальцами (scale + pan центра щипка); один палец — pan при zoom > 1.
- Жесты только на области картинки (`touchAction: none`); страница/диалог не зумятся.

### 2026-10-21 — UI редактора экскурсии + shared forms

- `@shared/ui/form-input` / `form-select` — FormLabel + OutlinedInput/Select (+ helperText); `useId`; `required` на control (HTML5).
- Пока только редактор; auth/review остаются на TextField.
- Точки: accordion (одна раскрыта); summary — название, Select позиции (`aria-label`), удаление; минимум одна точка.
- `reorderPlace` — перестановка на произвольный индекс + перенумерация `sortOrder`.
- Полезные ссылки: компактный список ↔ режим правки полей.
- Форма + fixed footer Save/Cancel (`form=` / submit); `safe-area-inset-bottom`.
- Тема: multiline padding через `ownerState` (MUI 9).
- План «UI + шрифт» отмечен частично (см. Планы).

### 2026-10-21 — Visitor/гид: каркас, карта, отзыв после reload

- Общий каркас: `100dvh` + заголовок над скроллом + скрытая полоса (`@shared/lib/hide-scrollbar`) + нижние действия.
- Visitor: название точки сверху; «К актуальной» только если ушёл с маяка; карта точки — FAB (mobile) + кнопка в SideMenu; без title/subtitle экскурсии в viewer.
- Отзыв: после «Отправить» / «Не сейчас» → `gid.review_ui.{runId}`; reload в окне 10 мин показывает «спасибо» / «можно закрыть», не пустую форму. БД не менялась.

### 2026-10-21 — Одна активная сессия на гида

- Правило: не больше одного `excursion_runs` со `status = active` на `owner_id`.
- `startExcursion` стопает все свои active перед новым запуском; unique violation → «Уже есть активная сессия».
- Кабинет: при live в списке только эта экскурсия; блок «Активная сессия» — одна запись.
- Миграция: `010_one_active_run_per_owner.sql` (зачистка дублей + partial unique index).

### 2026-10-21 — Один шрифт Inter

- Вместо Literata + Manrope — `Inter` на весь UI (Google Fonts).

### 2026-10-21 — Тема в shared + шкала высот

- MUI theme → `@shared/config/theme` (palette, typography, shape, sizes, components/*).
- Высоты control: `small` 32 / `medium` 40 / `large` 48; multiline без жёсткой высоты.
- У multiline padding только на root (дефолт MUI); на textarea `padding: 0` через `ownerState.multiline` (в MUI 9 нет класса `inputMultiline`).
- `app` только подключает `ThemeProvider`.

### 2026-10-21 — Auth UI и размеры MUI по умолчанию

- В теме: все MUI-компоненты с `size` / `MuiSvgIcon.fontSize` → `small` по умолчанию.
- Инпуты: фиксированная высота (`controlHeight`) + вертикальное центрирование текста (flex, без `height: 100%` на input).
- Auth-формы: placeholder вместо label, компактный spacing; shell компактнее (`h6`, `p: 2`).

### 2026-10-21 — Фикс отзывов и учёта посетителей

- `review_insert_allowed` → SECURITY DEFINER (anon не SELECT visitors → exists всегда false).
- `touchRunVisitor`: insert вместо upsert (без SELECT у anon upsert ломался).
- Миграция: `009_fix_review_visitor_rls.sql`.

### 2026-10-21 — Маяк актуальной точки (гид ↔ visitor)

- `current_place_id` на `excursion_runs`; гид обновляет при «Дальше» / меню.
- Visitor: подсветка в меню + «К актуальной точке» (без автопрыжка).
- Миграция: `008_run_current_place.sql`.

### 2026-10-20 — Зафиксирован бэклог UX

- В `CONTEXT.md` → «Планы»: UI/шрифт; фото зум+свайп; планшет гида (только фото); подсветка/синхрон активной точки; сжатие/лоадер медиа.

### 2026-10-20 — Подсказки и запуски только свои

- `place_hints`: подсказки вне `places`; RLS только владельцу (anon не видит даже через API).
- Кабинет / RLS: активные запуски только `owner_id = auth.uid()`; authenticated ещё может читать reviewable run чужого гида для `/e/:runId` под логином.
- Миграция: `007_secure_hints_own_runs.sql` (и правки 001 / 004).

### 2026-10-20 — Отзывы посетителей и статистика

- Visitor: контент только пока live; после конца — экран отзыва на 10 мин (стоп или истечение по таймеру); «Не сейчас».
- Отзыв только если device в `excursion_run_visitors` (live); unique(run, device); excursion_id = run; places после конца по RLS недоступны.
- Кабинет → «Статистика» → `/cabinet/excursions/:id/stats`; `/reports` redirect.
- Миграция: `006_reviews_visitors.sql`.

### 2026-10-20 — Просмотр отчётов по экскурсии

- Кабинет → «Отчёты» → `/cabinet/excursions/:id/reports` (заменено статистикой, см. выше).
- Список завершённых сессий + таймлайн; данные из `excursion_run_events`.

### 2026-10-20 — «Дальше» и отчёт по времени у гида

- Кнопка «Дальше» / на последней «Завершить»; переходы пишутся в `excursion_run_events`.
- Меню тоже фиксирует время смены точки.
- После стопа — экран отчёта (начало → точки → конец).
- Миграция: `005_run_events.sql`.

### 2026-10-20 — Одна точка на экране вместо longread

- Visitor и гид: меню выбирает активную точку, контент только по ней.
- Убраны якоря / scroll-spy по секциям.

### 2026-10-20 — Экран гида и подсказки на точках

- `places.hints`; поле в редакторе; visitor select без hints.
- «Запустить» → `/cabinet/runs/:runId`: меню как у visitor, контент = подсказки.
- QR fullscreen (чёрный фон) из меню; старт / elapsed / «Остановить».
- Миграция: `004_place_hints.sql` (и колонка в `001_init.sql`).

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
