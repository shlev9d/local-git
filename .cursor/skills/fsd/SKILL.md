---
name: fsd
description: >-
  FSD-шаблон «Карманный гид»: слои, segment API, pages-first, colocation.
  Use when placing code, adding slices, or fixing import violations.
---

# FSD

## Source of truth

1. [`.cursor/rules/fsd.mdc`](../../rules/fsd.mdc)
2. [`.cursor/ARCHITECTURE.md`](../../ARCHITECTURE.md)

## Checklist

```
- [ ] Слой верный (pages-first; вынос только при 2+ потребителях)
- [ ] Код рядом с единственным caller (colocation)
- [ ] Slice: segment ui|model|lib + index.ts
- [ ] Импорт @layer/slice или @layer/slice/segment (не deep file)
- [ ] Внутри slice — relative imports
- [ ] Нет feature-facade над entity
```
