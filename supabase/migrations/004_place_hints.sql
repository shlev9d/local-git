-- Подсказки гида: отдельная таблица (не колонка places).
-- Для БД, где уже применяли старый 004 с places.hints — см. 007.
-- Безопасно выполнять повторно.

create table if not exists public.place_hints (
  place_id uuid primary key references public.places (id) on delete cascade,
  content text not null default ''
);

grant select, insert, update, delete on table public.place_hints to authenticated;

alter table public.place_hints enable row level security;

drop policy if exists "place_hints_select_own" on public.place_hints;
drop policy if exists "place_hints_insert_own" on public.place_hints;
drop policy if exists "place_hints_update_own" on public.place_hints;
drop policy if exists "place_hints_delete_own" on public.place_hints;

create policy "place_hints_select_own"
  on public.place_hints for select to authenticated
  using (public.owns_place(place_id));

create policy "place_hints_insert_own"
  on public.place_hints for insert to authenticated
  with check (public.owns_place(place_id));

create policy "place_hints_update_own"
  on public.place_hints for update to authenticated
  using (public.owns_place(place_id))
  with check (public.owns_place(place_id));

create policy "place_hints_delete_own"
  on public.place_hints for delete to authenticated
  using (public.owns_place(place_id));
