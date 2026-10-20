-- Отзывы посетителей + уникальные устройства (device_id)
-- Безопасно выполнять повторно.

-- ---------------------------------------------------------------------------
-- Visitors (уникальные открытия сессии)
-- ---------------------------------------------------------------------------

create table if not exists public.excursion_run_visitors (
  run_id uuid not null references public.excursion_runs (id) on delete cascade,
  device_id text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (run_id, device_id)
);

create index if not exists excursion_run_visitors_run_id_idx
  on public.excursion_run_visitors (run_id);

-- ---------------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------------

create table if not exists public.excursion_reviews (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.excursion_runs (id) on delete cascade,
  excursion_id uuid not null references public.excursions (id) on delete cascade,
  device_id text not null,
  rating numeric(2, 1) not null
    check (rating >= 0 and rating <= 5 and (rating * 2) = trunc(rating * 2)),
  comment text not null default ''
    check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (run_id, device_id)
);

create index if not exists excursion_reviews_excursion_id_idx
  on public.excursion_reviews (excursion_id, created_at desc);

create index if not exists excursion_reviews_run_id_idx
  on public.excursion_reviews (run_id);

-- Live или недавно завершена (стоп / истечение) — 10 мин на отзыв
create or replace function public.is_run_reviewable(run public.excursion_runs)
returns boolean
language sql
stable
as $$
  select
    public.is_run_live(run)
    or (
      not public.is_run_live(run)
      and run.ends_at > now() - interval '10 minutes'
    );
$$;

create or replace function public.run_is_reviewable(p_run_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.excursion_runs r
    where r.id = p_run_id
      and public.is_run_reviewable(r)
  );
$$;

create or replace function public.run_is_live(p_run_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.excursion_runs r
    where r.id = p_run_id
      and public.is_run_live(r)
  );
$$;

-- Отзыв: run reviewable + excursion_id от этого run + device уже в visitors.
-- SECURITY DEFINER: anon не имеет SELECT на visitors, иначе exists() всегда false.
create or replace function public.review_insert_allowed(
  p_run_id uuid,
  p_excursion_id uuid,
  p_device_id text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.run_is_reviewable(p_run_id)
    and exists (
      select 1
      from public.excursion_runs r
      where r.id = p_run_id
        and r.excursion_id = p_excursion_id
    )
    and exists (
      select 1
      from public.excursion_run_visitors v
      where v.run_id = p_run_id
        and v.device_id = p_device_id
    );
$$;

revoke all on function public.review_insert_allowed(uuid, uuid, text) from public;
grant execute on function public.review_insert_allowed(uuid, uuid, text)
  to anon, authenticated;

-- ---------------------------------------------------------------------------
-- GRANT
-- ---------------------------------------------------------------------------

grant select, insert, update on table public.excursion_run_visitors to authenticated;
grant insert, update on table public.excursion_run_visitors to anon;
grant select on table public.excursion_reviews to authenticated;
grant insert on table public.excursion_reviews to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.excursion_run_visitors enable row level security;
alter table public.excursion_reviews enable row level security;

drop policy if exists "visitors_select_own_runs" on public.excursion_run_visitors;
drop policy if exists "visitors_insert_reviewable" on public.excursion_run_visitors;
drop policy if exists "visitors_update_reviewable" on public.excursion_run_visitors;
drop policy if exists "visitors_insert_live" on public.excursion_run_visitors;
drop policy if exists "visitors_update_live" on public.excursion_run_visitors;

create policy "visitors_select_own_runs"
  on public.excursion_run_visitors for select to authenticated
  using (public.owns_run(run_id));

-- Учёт посещения только пока сессия live (после стопа/истечения новых visitor нет)
create policy "visitors_insert_live"
  on public.excursion_run_visitors for insert to anon, authenticated
  with check (public.run_is_live(run_id));

create policy "visitors_update_live"
  on public.excursion_run_visitors for update to anon, authenticated
  using (public.run_is_live(run_id))
  with check (public.run_is_live(run_id));

drop policy if exists "reviews_select_own" on public.excursion_reviews;
drop policy if exists "reviews_insert_reviewable" on public.excursion_reviews;

create policy "reviews_select_own"
  on public.excursion_reviews for select to authenticated
  using (public.owns_excursion(excursion_id));

create policy "reviews_insert_reviewable"
  on public.excursion_reviews for insert to anon, authenticated
  with check (
    public.review_insert_allowed(run_id, excursion_id, device_id)
  );

-- Хелперы: экскурсия / точка в окне отзыва
create or replace function public.excursion_has_reviewable_run(p_excursion_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.excursion_runs r
    where r.excursion_id = p_excursion_id
      and public.is_run_reviewable(r)
  );
$$;

create or replace function public.place_excursion_has_reviewable_run(p_place_id uuid)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.places p
    where p.id = p_place_id
      and public.excursion_has_reviewable_run(p.excursion_id)
  );
$$;

-- Anon: читать run / excursion / places в окне отзыва (после стопа)
drop policy if exists "runs_select_reviewable_anon" on public.excursion_runs;
create policy "runs_select_reviewable_anon"
  on public.excursion_runs for select to anon
  using (public.is_run_reviewable(excursion_runs));

drop policy if exists "excursions_select_reviewable" on public.excursions;
create policy "excursions_select_reviewable"
  on public.excursions for select to anon, authenticated
  using (public.excursion_has_reviewable_run(id));

-- Контент точек только пока live (places_select_live в 001).
-- После конца сессии reviewable-политики на places не даём — только заголовок + отзыв.
drop policy if exists "places_select_reviewable" on public.places;
drop policy if exists "place_images_select_reviewable" on public.place_images;
drop policy if exists "place_links_select_reviewable" on public.place_links;
