-- Музы Зильбера / local-gid
-- Выполнить в Supabase → SQL Editor → Run
-- Без seed: экскурсии пустые, контент создаётся в кабинете
-- Публичный доступ: excursion_runs (уникальная ссылка на каждый запуск)

-- ---------------------------------------------------------------------------
-- 1. Таблицы
-- ---------------------------------------------------------------------------

create table public.excursions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  duration_minutes integer not null default 90
    check (duration_minutes > 0),
  places jsonb not null default '{}'::jsonb,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index excursions_owner_id_idx on public.excursions (owner_id);
create index excursions_updated_at_idx on public.excursions (updated_at desc);

create table public.excursion_runs (
  id uuid primary key default gen_random_uuid(),
  excursion_id uuid not null references public.excursions (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  excursion_title text not null,
  status text not null default 'active'
    check (status in ('active', 'stopped')),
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

-- ---------------------------------------------------------------------------
-- 2. updated_at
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

create trigger excursion_runs_set_updated_at
before update on public.excursion_runs
for each row execute function public.set_updated_at();

-- Живая сессия: active и не истекла
create or replace function public.is_run_live(run public.excursion_runs)
returns boolean
language sql
stable
as $$
  select run.status = 'active' and run.ends_at > now();
$$;

-- ---------------------------------------------------------------------------
-- 3. Права API
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select on table public.excursions to anon, authenticated;
grant insert, update, delete on table public.excursions to authenticated;

grant select on table public.excursion_runs to anon, authenticated;
grant insert, update on table public.excursion_runs to authenticated;

-- ---------------------------------------------------------------------------
-- 4. RLS
-- ---------------------------------------------------------------------------

alter table public.excursions enable row level security;
alter table public.excursion_runs enable row level security;

-- Кабинет: свои экскурсии
create policy "excursions_select_own"
  on public.excursions for select to authenticated
  using (owner_id = (select auth.uid()));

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

-- Visitor / любой: экскурсия, у которой есть живой run
create policy "excursions_select_via_live_run"
  on public.excursions for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.excursion_runs r
      where r.excursion_id = excursions.id
        and public.is_run_live(r)
    )
  );

-- Runs: гид создаёт только для своей экскурсии
create policy "runs_insert_own"
  on public.excursion_runs for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1
      from public.excursions e
      where e.id = excursion_id
        and e.owner_id = (select auth.uid())
    )
  );

create policy "runs_update_own"
  on public.excursion_runs for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Все залогиненные видят runs (список активных на сервере)
create policy "runs_select_authenticated"
  on public.excursion_runs for select to authenticated
  using (true);

-- Посетитель: только живые runs
create policy "runs_select_live_anon"
  on public.excursion_runs for select to anon
  using (public.is_run_live(excursion_runs));

-- ---------------------------------------------------------------------------
-- 5. Realtime (visitor следит за stop / истечением)
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.excursion_runs;
