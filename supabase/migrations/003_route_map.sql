-- Общий маршрут экскурсии (если 001 уже применяли без этого поля)
-- Безопасно выполнять повторно.

alter table public.excursions
  add column if not exists route_map_url text not null default '';
