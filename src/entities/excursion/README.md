# entities/excursion

Домен экскурсии: хранение в localStorage, seed, флаг «запущена», URL для посетителя.

## Public API

- `@entities/excursion` — удобный barrel
- `@entities/excursion/model` — CRUD, running (`startExcursion` / `stopExcursion`)
- `@entities/excursion/lib` — `visitorUrl`

## Контракты

- Ключи storage: `musy.excursions`, `musy.excursions.seeded`, `musy.runningExcursionId`
- Одновременно запущена только одна экскурсия
