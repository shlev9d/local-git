-- Музы Зильбера / local-gid — нормализованная схема
-- Supabase SQL Editor → Run целиком
-- Если уже была старая схема (JSONB places / app_runtime) — сначала дроп ниже.

drop table if exists public.excursion_run_events cascade;
drop table if exists public.place_links cascade;
drop table if exists public.place_images cascade;
drop table if exists public.places cascade;
drop table if exists public.excursion_runs cascade;
drop table if exists public.excursions cascade;
drop table if exists public.app_runtime cascade;
drop function if exists public.is_run_live cascade;
drop function if exists app.runtime_row_id cascade;

-- ---------------------------------------------------------------------------
-- 1. Таблицы
-- ---------------------------------------------------------------------------

create table public.excursions (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  duration_minutes integer not null default 90
    check (duration_minutes > 0),
  -- Ссылка на общий маршрут (Яндекс/Google Maps и т.п.); пусто = кнопка скрыта
  route_map_url text not null default '',
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index excursions_owner_id_idx on public.excursions (owner_id);
create index excursions_updated_at_idx on public.excursions (updated_at desc);

create table public.places (
  id uuid primary key default gen_random_uuid(),
  excursion_id uuid not null references public.excursions (id) on delete cascade,
  sort_order integer not null check (sort_order >= 0),
  title text not null default '',
  map_link text not null default '',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index places_excursion_id_idx on public.places (excursion_id);
create index places_sort_idx on public.places (excursion_id, sort_order);

-- Подсказки гида — отдельно; anon сюда не имеет доступа
create table public.place_hints (
  place_id uuid primary key references public.places (id) on delete cascade,
  content text not null default ''
);

create table public.place_images (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  sort_order integer not null check (sort_order >= 0),
  url text not null,
  title text not null default '',
  created_at timestamptz not null default now()
);

create index place_images_place_id_idx on public.place_images (place_id);
create index place_images_sort_idx on public.place_images (place_id, sort_order);

create table public.place_links (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  sort_order integer not null check (sort_order >= 0),
  title text not null default '',
  url text not null default '',
  created_at timestamptz not null default now()
);

create index place_links_place_id_idx on public.place_links (place_id);
create index place_links_sort_idx on public.place_links (place_id, sort_order);

create table public.excursion_runs (
  id uuid primary key default gen_random_uuid(),
  excursion_id uuid not null references public.excursions (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  excursion_title text not null,
  status text not null default 'active'
    check (status in ('active', 'stopped')),
  -- Точка, на которой сейчас группа (ставит гид; visitor видит маяк)
  current_place_id uuid references public.places (id) on delete set null,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index excursion_runs_excursion_id_idx on public.excursion_runs (excursion_id);
create index excursion_runs_owner_id_idx on public.excursion_runs (owner_id);
create index excursion_runs_active_idx
  on public.excursion_runs (status, ends_at)
  where status = 'active';

create table public.excursion_run_events (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.excursion_runs (id) on delete cascade,
  kind text not null
    check (kind in ('started', 'place', 'stopped')),
  place_id uuid references public.places (id) on delete set null,
  place_index integer
    check (place_index is null or place_index >= 1),
  place_title text not null default '',
  occurred_at timestamptz not null default now()
);

create index excursion_run_events_run_id_idx
  on public.excursion_run_events (run_id, occurred_at);

-- ---------------------------------------------------------------------------
-- 2. updated_at + helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger excursions_set_updated_at
before update on public.excursions
for each row execute function public.set_updated_at();

create trigger places_set_updated_at
before update on public.places
for each row execute function public.set_updated_at();

create trigger excursion_runs_set_updated_at
before update on public.excursion_runs
for each row execute function public.set_updated_at();

create or replace function public.is_run_live(run public.excursion_runs)
returns boolean
language sql
stable
as $$
  select run.status = 'active' and run.ends_at > now();
$$;

-- Владелец экскурсии (для RLS дочерних таблиц)
create or replace function public.owns_excursion(p_excursion_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.excursions e
    where e.id = p_excursion_id
      and e.owner_id = (select auth.uid())
  );
$$;

create or replace function public.excursion_has_live_run(p_excursion_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.excursion_runs r
    where r.excursion_id = p_excursion_id
      and public.is_run_live(r)
  );
$$;

create or replace function public.owns_place(p_place_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.places p
    join public.excursions e on e.id = p.excursion_id
    where p.id = p_place_id
      and e.owner_id = (select auth.uid())
  );
$$;

create or replace function public.place_excursion_has_live_run(p_place_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.places p
    where p.id = p_place_id
      and public.excursion_has_live_run(p.excursion_id)
  );
$$;

create or replace function public.owns_run(p_run_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.excursion_runs r
    where r.id = p_run_id
      and r.owner_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------------
-- 3. GRANT
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select on table public.excursions to anon, authenticated;
grant insert, update, delete on table public.excursions to authenticated;

grant select on table public.places to anon, authenticated;
grant insert, update, delete on table public.places to authenticated;

grant select, insert, update, delete on table public.place_hints to authenticated;

grant select on table public.place_images to anon, authenticated;
grant insert, update, delete on table public.place_images to authenticated;

grant select on table public.place_links to anon, authenticated;
grant insert, update, delete on table public.place_links to authenticated;

grant select on table public.excursion_runs to anon, authenticated;
grant insert, update on table public.excursion_runs to authenticated;

grant select, insert on table public.excursion_run_events to authenticated;

-- ---------------------------------------------------------------------------
-- 4. RLS
-- ---------------------------------------------------------------------------

alter table public.excursions enable row level security;
alter table public.places enable row level security;
alter table public.place_hints enable row level security;
alter table public.place_images enable row level security;
alter table public.place_links enable row level security;
alter table public.excursion_runs enable row level security;
alter table public.excursion_run_events enable row level security;

-- excursions
create policy "excursions_select_own"
  on public.excursions for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "excursions_select_live"
  on public.excursions for select to anon, authenticated
  using (public.excursion_has_live_run(id));

create policy "excursions_insert_own"
  on public.excursions for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "excursions_update_own"
  on public.excursions for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "excursions_delete_own"
  on public.excursions for delete to authenticated
  using (owner_id = (select auth.uid()));

-- places
create policy "places_select_own"
  on public.places for select to authenticated
  using (public.owns_excursion(excursion_id));

create policy "places_select_live"
  on public.places for select to anon, authenticated
  using (public.excursion_has_live_run(excursion_id));

create policy "places_insert_own"
  on public.places for insert to authenticated
  with check (public.owns_excursion(excursion_id));

create policy "places_update_own"
  on public.places for update to authenticated
  using (public.owns_excursion(excursion_id))
  with check (public.owns_excursion(excursion_id));

create policy "places_delete_own"
  on public.places for delete to authenticated
  using (public.owns_excursion(excursion_id));

-- place_hints (только владелец точки)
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

-- place_images
create policy "place_images_select_own"
  on public.place_images for select to authenticated
  using (public.owns_place(place_id));

create policy "place_images_select_live"
  on public.place_images for select to anon, authenticated
  using (public.place_excursion_has_live_run(place_id));

create policy "place_images_insert_own"
  on public.place_images for insert to authenticated
  with check (public.owns_place(place_id));

create policy "place_images_update_own"
  on public.place_images for update to authenticated
  using (public.owns_place(place_id))
  with check (public.owns_place(place_id));

create policy "place_images_delete_own"
  on public.place_images for delete to authenticated
  using (public.owns_place(place_id));

-- place_links
create policy "place_links_select_own"
  on public.place_links for select to authenticated
  using (public.owns_place(place_id));

create policy "place_links_select_live"
  on public.place_links for select to anon, authenticated
  using (public.place_excursion_has_live_run(place_id));

create policy "place_links_insert_own"
  on public.place_links for insert to authenticated
  with check (public.owns_place(place_id));

create policy "place_links_update_own"
  on public.place_links for update to authenticated
  using (public.owns_place(place_id))
  with check (public.owns_place(place_id));

create policy "place_links_delete_own"
  on public.place_links for delete to authenticated
  using (public.owns_place(place_id));

-- excursion_runs
create policy "runs_insert_own"
  on public.excursion_runs for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and public.owns_excursion(excursion_id)
  );

create policy "runs_update_own"
  on public.excursion_runs for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "runs_select_authenticated"
  on public.excursion_runs for select to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_run_live(excursion_runs)
  );

create policy "runs_select_live_anon"
  on public.excursion_runs for select to anon
  using (public.is_run_live(excursion_runs));

create policy "run_events_select_own"
  on public.excursion_run_events for select to authenticated
  using (public.owns_run(run_id));

create policy "run_events_insert_own"
  on public.excursion_run_events for insert to authenticated
  with check (public.owns_run(run_id));

-- ---------------------------------------------------------------------------
-- 5. Realtime
-- ---------------------------------------------------------------------------

do $$
begin
  alter publication supabase_realtime add table public.excursion_runs;
exception
  when duplicate_object then null;
end $$;
