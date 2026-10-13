---
name: fsd
description: >-
  Apply Feature-Sliced Design (lite) for Музы Зильбера: where to place code,
  pages-first, and how to migrate gradually. Use when the user mentions FSD,
  layers, slices, restructuring, or where to put a module.
---

# FSD (Музы Зильбера)

## When to Use

- Упоминание FSD, слоёв, слайсов, реструктуризации
- Вопрос «куда положить» компонент / хук / storage / auth
- Планирование миграции к FSD или Supabase-слою данных

## Source of truth

1. [`.cursor/rules/fsd.mdc`](../../rules/fsd.mdc) — правила слоёв и pages-first  
2. [`.cursor/ARCHITECTURE.md`](../../ARCHITECTURE.md) — целевой скелет и карта  
3. [`CONTEXT.md`](../../../CONTEXT.md) — фактическое состояние продукта  

**Не** использовать правила Nemesis (Redux, Three.js, `apps/` plural, `legacy.mdc` с запретом `components/`).

## Checklist

```
FSD placement:
- [ ] Один экран / один потребитель? → оставить локально (cabinet|pages|components)
- [ ] Инфраструктура без домена? → utils / shared (позже)
- [ ] Повторное user-action? → feature (когда слой есть)
- [ ] Домен в нескольких местах? → entity (excursion, place, session)
- [ ] Не делать big-bang всего src за один раз
```

## Gradual migration (preferred)

1. Выделить `entities/excursion` (types + storage CRUD + running) за public API  
2. Страницы кабинет/visitor импортируют только public API  
3. Потом `features/auth`, `features/start-session`  
4. Потом `app` + `pages` + path aliases  

Пока слоёв нет — **colocation** важнее формальной раскладки (skill `code-colocation`).
