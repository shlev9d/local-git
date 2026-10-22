# Контекст проекта «Карманный гид»

> Живой файл: продукт, договорённости, актуальные решения.  
> Слои и импорты — `.cursor/ARCHITECTURE.md` / rules. Не дублируй код и секреты.

## О проекте

**Карманный гид** — кабинет гида (CRUD экскурсий, запуск с QR) + экран посетителя по публичной ссылке (одна точка за раз, меню маршрута).

- **Стек:** React + Vite + TypeScript + MUI + react-router-dom + Supabase (Auth + Postgres)
- **Архитектура:** FSD lite (`app` → `pages` → `widgets` → `features` → `entities` → `shared`)
- **Деплой:** Vercel (Hobby), GitHub `shlev9d/local-git`, ветка `main`
- **Бэкенд:** Supabase project `local-gid`
- **Данные:** Postgres `excursions` → `places` → `place_images` / `place_links` / `place_hints`; `excursion_runs` (+ events / visitors / reviews). Домен только в Supabase (не localStorage)
- **Медиа:** черновик = data URL → Save → Storage `excursion-images` (WebP ~1080, q≈0.68). TTL объекта = duration + окно отзыва (clamp 30 мин…3 ч). Лоадер экскурсии = JSON + warm фото текущей точки

### Маршруты

- `/` → `/auth/login`; `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`
- `/cabinet` — список (+ одна active-сессия)
- `/cabinet/excursions/new` | `/:id` — редактор (в БД только после Save)
- `/cabinet/excursions/:id/stats` — статистика (только без live: в кабинете при активной сессии кнопки stats нет)
  - `…/stats/reviews` — все отзывы экскурсии
  - `…/stats/chronology` — по точкам: среднее / мин / макс время (по stopped-запускам; dwell = до следующего события таймлайна)
  - `…/stats/:runId` — детали запуска (устройства, оценка, отзывы, события)
  - `/reports` → redirect на stats
- `/cabinet/runs/:runId` — экран гида
- `/e/:runId` — visitor без auth (live + 10 мин на отзыв после стопа/истечения)

### Поведение сессии

«Запустить» → `excursion_runs` + экран гида; visitor `/e/{runId}`. «Остановить» → `stopped`. Realtime у гида и visitor.  
Маяк: `current_place_id`; visitor — подсветка + «К актуальной», меню свободно.  
Одна active-сессия на гида; в кабинете при live — только она.  
Подсказки — `place_hints` (только владелец).  
Отзыв: 0–5 ×0.5, ≤500 символов; после визита (live → visitors); unique(run, device); окно 10 мин. UI «уже ответил» — `gid.review_ui.{runId}` (чистится, когда run недоступен).  
localStorage только: `gid.device_id`, `gid.review_ui.*`, сессия Auth SDK.

## Репозиторий и деплой

| | |
|---|---|
| GitHub | https://github.com/shlev9d/local-git |
| Vercel | автодеплой `main`; Vite → `dist`; `vercel.json` SPA |
| Env | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
| Локально | `npm run dev` / `--host`; вне LAN — `npx cloudflared tunnel --url http://localhost:5173` |

## Модель

Auth: Supabase Email (без confirm). Создание — черновик до Save; удаление — БД + папка Storage сразу.

```ts
type Place = {
  title: string
  link: string // карта
  images: { link: string; title: string }[] // save = URL Storage; черновик = data URL
  description: string | null
  hints: string // только гид
  links: { id: number; title: string; link: string }[]
  sortOrder: number
}
```

## UI / UX

- Каркас: `100dvh`, header/footer вне скролла, контент без полосы (`PageShell` / `PageLoading`). Кабинет: один bootstrap в layout (экскурсии + stats + active runs) — переходы без лоадеров; запуск → оверлей только на warm.
- Время едино: момент `ДД.ММ.ГГ / ЧЧ:ММ`, интервал `… / ЧЧ:ММ – ЧЧ:ММ`, длительность `ЧЧ:ММ` (`formatDateTime` / `formatDateTimeRange` / `formatDuration`).
- Статистика: шапка как в редакторе; период Неделя/Месяц/Все + page в query; список запусков — строка 38px, pageSize от высоты области; клик → детали запуска.
- Таймлайн событий: время этапа + длительность до следующего; у «Конец» — «общее» суммарное.
- Длинные названия (экскурсия, точка, ссылка, строка списка) — `Typography noWrap`; в flex/grid у контейнера текста — `minWidth: 0`.
- Одна активная точка; низ — действия. Меню: desktop sticky, mobile FAB → Drawer.
- Visitor: карта точки; гид: подсказки + QR + «Фото точки».
- Fullscreen фото: pinch/zoom/rotate/pan; свайп при scale=1.
- Зум страницы выкл.; оверлеи → `useHistoryOverlay`; stay-in-app.
- Тема: Inter; холодный сине-серый + тёплый акцент; controls 32/40/48, default `small`.
- Редактор: accordion-точки, FormInput/FormSelect, Save/Cancel в footer → список (+ «Сохранено»).

## Сознательно убрано

Seed / хардкод маршрута; localStorage экскурсий/running; шапка «Авторская экскурсия» во viewer.

## Ограничения

1. `gid.device_id` / `gid.review_ui.*` — не защита от накрутки.
2. Залогиненный theoretically может читать чужой live run через API (нужно для `/e/:runId` под логином).
3. Нет автотестов; Save не одной транзакцией; нет Error Boundary.
4. Период на stats режет только список запусков; reviews/chronology пока за всё время.

Для демо со знакомыми ок; перед массовым QR — тесты, Error Boundary, надёжнее Save.

## Статус (2026-10-22)

Ядро, layout и UI статистики к демо готовы.

**Дальше:** Error Boundary / тесты / atomic Save; при необходимости — period на reviews/chronology; FormInput в auth/review.

## История изменений

Краткий журнал. Старые прототипы не расписываем.

### 2026-10-22

- UI: обрыв длинных названий (`Typography noWrap` + `minWidth: 0` в flex) в шапках, списках, меню, таймлайне.
- Статистика: список запусков (период, pageSize по высоте), детали run, отзывы, хронология по точкам; единый формат времени.
- Visitor: нет сессии → алерт; `gid.review_ui.*` чистится по окончании.
- Единый layout (`PageShell` / loading / FAB / `usePlaceBrowser`); медиа WebP + warm + TTL; history-overlay + без зума страницы.

### 2026-10-21

- Редактор accordion + FormInput; тема; одна active-сессия; маяк; отзывы/visitors; каркас visitor/гид.

### 2026-10-20…15

- Подсказки, отзывы/статистика, таймлайн, экран гида, черновик до Save, Storage, схема + Auth, бренд.

### 2026-10-13…09

- FSD-шаблон; старт Vite/MUI/Vercel; этот CONTEXT.

---

## Как дополнять

1. Значимое решение → блок выше + **одна** строка в историю (дата).
2. Не раздувай историю микро-правками; схлопывай день/тему.
3. Смена слоёв/API → ещё `ARCHITECTURE.md`.
