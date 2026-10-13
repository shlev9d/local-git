---
name: code-colocation
description: >-
  Keep code next to its only consumer; hide internals behind one entry;
  promote to shared only when a second real consumer appears. Use when adding,
  deleting, or splitting modules in Музы Зильбера.
---

# Code Colocation

**Local by default, shared by necessity.**

Для выбора FSD-слоя сначала смотри skill `fsd` / [fsd.mdc](../../rules/fsd.mdc). Этот skill — про расположение **внутри** текущей зоны (`cabinet/`, `pages/`, `components/`, `utils/`).

## Principles

- Код рядом с местом использования
- Поведение локально читаемо
- Внутренности не торчат наружу
- Наверх (shared / entity) — только при **втором реальном** потребителе

## When to Run

- Добавление файла, хелпера, подкомпонента
- Удаление кода или потребителя
- Разбиение большого файла (например редактор экскурсии)

Не аудитить весь репозиторий — только scope текущей задачи.

## Canonical folder (несколько файлов → одна capability)

```
excursion-editor/
  excursion-editor-page.tsx    # или index re-export только page
  place-block-editor.tsx       # private
  image-upload-field.tsx       # private
  index.ts                     # export { ExcursionEditorPage } only
```

Не создавать папку ради одного файла. Не реэкспортировать types/helpers «на всякий случай».

## Adding

1. Поиск похожего кода рядом → в `utils/` → (позже shared)
2. Есть модуль — переиспользовать
3. Второй потребитель похожей логики — поднять на общий уровень
4. Иначе — оставить рядом с вызывающим кодом

## Deleting

| Оставшиеся импортеры | Действие |
|---|---|
| 0 | удалить модуль |
| 1 | demote рядом с единственным caller |
| 2+ | оставить общим |

## Confirm

- Нет дубля логики
- Нет «общего» модуля с одним потребителем
- Public API папки — один главный export
