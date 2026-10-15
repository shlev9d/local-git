# entities/excursion

CRUD экскурсий и публичные сессии запуска (`excursion_runs`) через Supabase.

## Public API

- `@entities/excursion` — barrel
- `@entities/excursion/model` — async API + типы
- `@entities/excursion/lib` — `visitorUrl(runId)` → `/e/{runId}`

Seed / localStorage не используются. Контент создаётся в кабинете.
