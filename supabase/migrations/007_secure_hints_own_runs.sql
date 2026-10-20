-- Подсказки гида — отдельная таблица (только владелец).
-- Запуски для authenticated — свои или reviewable (visitor под логином).
-- Безопасно выполнять повторно.

-- ---------------------------------------------------------------------------
-- place_hints
-- ---------------------------------------------------------------------------

create table if not exists public.place_hints (
  place_id uuid primary key references public.places (id) on delete cascade,
  content text not null default ''
);

-- Перенос из places.hints, если колонка ещё есть
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'places'
      and column_name = 'hints'
  ) then
    insert into public.place_hints (place_id, content)
    select id, coalesce(hints, '')
    from public.places
    on conflict (place_id) do update
      set content = excluded.content;

    alter table public.places drop column hints;
  end if;
end $$;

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

-- ---------------------------------------------------------------------------
-- runs: не «все сессии сервера», а свои (+ reviewable для /e под логином)
-- ---------------------------------------------------------------------------

drop policy if exists "runs_select_authenticated" on public.excursion_runs;
create policy "runs_select_authenticated"
  on public.excursion_runs for select to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_run_reviewable(excursion_runs)
  );
