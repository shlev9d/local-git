# entities/excursion

CRUD экскурсий и публичные сессии через Supabase (нормализованные таблицы).

## БД

`excursions` → `places` → `place_images` / `place_links` / `place_hints` (только владелец)  
`excursion_runs` — публичный `/e/{runId}`; гид — `/cabinet/runs/{runId}`  
`excursion_run_events` — таймлайн старт / точки / стоп для отчёта гида

## Public API

- `@entities/excursion` / `model` — async API (`saveExcursion` insert или update)  
- `@entities/excursion/lib` — `visitorUrl`, `createLocalDraft` (черновик до Save)

Создание: `/cabinet/excursions/new` → локальный черновик → первый Save пишет в БД.  
Удаление экскурсии: из кабинета сразу (`removeExcursion` + Storage).

На клиенте `places` остаётся `Record<id, Place>`; в БД — строки с `sort_order`.
