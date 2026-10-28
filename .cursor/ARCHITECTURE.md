# Архитектура — FSD-шаблон

Продукт: [`CONTEXT.md`](../CONTEXT.md).  
Правила: [`.cursor/rules/fsd.mdc`](rules/fsd.mdc).

## Слои

```
app → pages → widgets → features → entities → shared
```

Один SPA → слой **`app/`** (не `apps/`). Redux/saga/Three не используем.

```
src/
  main.tsx                 # import from '@app/index'
  app/                     # ThemeProvider, createBrowserRouter (auth, cabinet, visitor, legacy, 404/error)
  pages/                   # auth/*, cabinet-list (+ layout bootstrap), excursion-editor, excursion-stats, guide-run, visitor
  widgets/                 # excursion-viewer, place-section, side-menu, run-qr-panel, run-timeline-report
  features/                # auth, upload-image, submit-review (ui + lib review_ui state)
  entities/                # excursion, place
  shared/api/supabase      # createClient (Auth / later DB)
  shared/config/theme      # MUI theme (palette, sizes, components)
  shared/routing/          # AppRoute + nested paths (auth/cabinet/visitor/home/legacy)
  shared/lib/              # compress-image, preload-images, excursion-images, device-id, hide-scrollbar, disable-page-zoom, history-overlay, format-date, rich-text
  shared/ui/               # form-input, form-select, rich-text-input, rich-text-view, page-shell, page-loading
```

## Каркас slice (эталон)

```
slice-name/
  README.md              # что / зачем
  index.ts               # тонкий barrel → './ui' | './model' | './lib'
  ui/index.ts            # segment public API
  model/index.ts
  lib/index.ts           # при необходимости
```

## Импорты

Aliases (как в Nemesis): только `@layer/*`.

| Предпочтительно | Пример |
|---|---|
| Segment API | `@entities/excursion/model`, `@features/auth/ui` |
| Slice barrel | `@widgets/run-qr-panel` |
| Внутри slice | относительные пути (`../model`) |

Не импортировать файлы внутри сегмента снаружи (`.../ui/require-auth` — плохо; `.../ui` — хорошо).

## Pages-first

Код одного экрана остаётся в page, пока нет второго потребителя.  
Пример: толстый `excursion-editor`; наружу вынесен только `upload-image`.

## Где что лежит

| Ответственность | Slice |
|---|---|
| CRUD + runs + reviews/visitors/stats + visitorUrl | `@entities/excursion` (model: `excursions-api` / `runs-api` / `reviews-api`; visitor — RPC `get_visitor_session`) |
| Типы/хелперы точки + `usePlaceBrowser` | `@entities/place` |
| Логин / сессия (`AuthProvider`, `useAuth`) / RequireAuth / RequireGuest | `@features/auth` |
| Сборка маршрутов (`createBrowserRouter`, 404 / errorElement) | `@app` → `routes/` |
| Константы путей (`paths.cabinet.excursions.stats…`) | `@shared/routing/paths` |
| Post-login redirect из `state.from` | `@shared/routing/lib` |
| Файл → PlaceImage | `@features/upload-image` |
| Форма отзыва visitor | `@features/submit-review` |
| Viewer / QR / timeline / SideMenu(+Layout, FAB-pr) | `@widgets/*` |
| Экраны | `@pages/*` |
| Кабинет: layout + bootstrap (экскурсии/stats/runs) | `@pages/cabinet-list` (`CabinetLayout` / `useCabinetData`); API `bootstrapCabinet` |
| Router / ThemeProvider | `@app` |
| MUI theme | `@shared/config/theme` |
| Клиент Supabase | `@shared/api/supabase` |
| Compress (WebP) | `@shared/lib/compress-image` |
| Preload URL groups | `@shared/lib/preload-images` |
| Warm фото + browse точек | `@entities/place/lib` (`warmExcursionImages`, `usePlaceBrowser`) |
| Storage cleanup | `@shared/lib/excursion-images` |
| device_id (localStorage) | `@shared/lib/device-id` |
| ru-форматтеры дат | `@shared/lib/format-date` |
| FormLabel + OutlinedInput | `@shared/ui/form-input` |
| FormLabel + Select | `@shared/ui/form-select` |
| Подсказки: sanitize / empty | `@shared/lib/rich-text` |
| Rich-text поле (b/i/u/фон) | `@shared/ui/rich-text-input` |
| Отображение rich-text | `@shared/ui/rich-text-view` |
| Каркас экрана 100dvh | `@shared/ui/page-shell` |
| Центрированный лоадер (+ оверлей поверх роутов) | `@shared/ui/page-loading` |

Не создавать feature-фасады над entity (pass-through). Не плодить пустые `api/` / `providers/` без реального клиента.
