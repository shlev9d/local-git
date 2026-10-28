# features/auth

Авторизация кабинета через Supabase Auth (email + password).

## Public API

- `@features/auth` — barrel
- `@features/auth/model` — signIn / signUp / signOut / reset, `AuthProvider`, `useAuth`
- `@features/auth/ui` — `RequireAuth`, `RequireGuest`, `AuthShell`

Клиент: `@shared/api/supabase`.  
Формы экранов — в `pages/*` (pages-first).
