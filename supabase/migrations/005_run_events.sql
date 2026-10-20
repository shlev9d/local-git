-- Таймлайн сессии гида: старт, переходы по точкам, стоп
-- Безопасно выполнять повторно.

create table if not exists public.excursion_run_events (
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

create index if not exists excursion_run_events_run_id_idx
  on public.excursion_run_events (run_id, occurred_at);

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

grant select, insert on table public.excursion_run_events to authenticated;

alter table public.excursion_run_events enable row level security;

drop policy if exists "run_events_select_own" on public.excursion_run_events;
drop policy if exists "run_events_insert_own" on public.excursion_run_events;

create policy "run_events_select_own"
  on public.excursion_run_events for select to authenticated
  using (public.owns_run(run_id));

create policy "run_events_insert_own"
  on public.excursion_run_events for insert to authenticated
  with check (public.owns_run(run_id));
