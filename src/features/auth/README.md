# features/auth

Авторизация кабинета через Supabase Auth (email + password).

## Public API

- `@features/auth` — barrel
- `@features/auth/model` — signIn / signUp / signOut / reset, `AuthProvider`, `useAuthSession`
- `@features/auth/ui` — `RequireAuth`, `AuthShell`

Клиент: `@shared/api/supabase`.  
Формы экранов — в `pages/*` (pages-first).
