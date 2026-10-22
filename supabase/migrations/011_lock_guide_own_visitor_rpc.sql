-- Гид (authenticated): SELECT только своих строк.
-- Visitor: контент только через get_visitor_session(run_id) — без enumerate чужих live.
-- Безопасно выполнять повторно.

-- ---------------------------------------------------------------------------
-- Helpers для INSERT-политик visitors (anon без SELECT на runs)
-- ---------------------------------------------------------------------------

create or replace function public.run_is_live(p_run_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.excursion_runs r
    where r.id = p_run_id
      and public.is_run_live(r)
  );
$$;

create or replace function public.run_is_reviewable(p_run_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.excursion_runs r
    where r.id = p_run_id
      and public.is_run_reviewable(r)
  );
$$;

revoke all on function public.run_is_live(uuid) from public;
revoke all on function public.run_is_reviewable(uuid) from public;
grant execute on function public.run_is_live(uuid) to anon, authenticated;
grant execute on function public.run_is_reviewable(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Authenticated: только свои запуски
-- ---------------------------------------------------------------------------

drop policy if exists "runs_select_authenticated" on public.excursion_runs;
create policy "runs_select_authenticated"
  on public.excursion_runs for select to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Убрать широкие SELECT live/reviewable (enumerate всех сессий)
-- ---------------------------------------------------------------------------

drop policy if exists "excursions_select_live" on public.excursions;
drop policy if exists "excursions_select_reviewable" on public.excursions;

drop policy if exists "places_select_live" on public.places;
drop policy if exists "places_select_reviewable" on public.places;

drop policy if exists "place_images_select_live" on public.place_images;
drop policy if exists "place_images_select_reviewable" on public.place_images;

drop policy if exists "place_links_select_live" on public.place_links;
drop policy if exists "place_links_select_reviewable" on public.place_links;

drop policy if exists "runs_select_live_anon" on public.excursion_runs;
drop policy if exists "runs_select_reviewable_anon" on public.excursion_runs;

-- ---------------------------------------------------------------------------
-- private RPC: сессия посетителя по конкретному run_id
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon, authenticated;

create or replace function private.build_visitor_session(p_run_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r public.excursion_runs%rowtype;
  live boolean;
  e public.excursions%rowtype;
  places_json jsonb := '[]'::jsonb;
begin
  select * into r
  from public.excursion_runs
  where id = p_run_id;

  if not found then
    return null;
  end if;

  if not public.is_run_reviewable(r) then
    return null;
  end if;

  live := public.is_run_live(r);

  select * into e
  from public.excursions
  where id = r.excursion_id;

  if not found then
    return null;
  end if;

  if live then
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'sort_order', p.sort_order,
          'title', p.title,
          'map_link', p.map_link,
          'description', p.description,
          'place_images', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'sort_order', i.sort_order,
                'url', i.url,
                'title', i.title
              )
              order by i.sort_order
            )
            from public.place_images i
            where i.place_id = p.id
          ), '[]'::jsonb),
          'place_links', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'sort_order', l.sort_order,
                'title', l.title,
                'url', l.url
              )
              order by l.sort_order
            )
            from public.place_links l
            where l.place_id = p.id
          ), '[]'::jsonb)
        )
        order by p.sort_order
      ),
      '[]'::jsonb
    )
    into places_json
    from public.places p
    where p.excursion_id = e.id;
  end if;

  return jsonb_build_object(
    'live', live,
    'run', jsonb_build_object(
      'id', r.id,
      'excursion_id', r.excursion_id,
      'excursion_title', r.excursion_title,
      'status', r.status,
      'current_place_id', r.current_place_id,
      'started_at', r.started_at,
      'ends_at', r.ends_at,
      'updated_at', r.updated_at
    ),
    'excursion', jsonb_build_object(
      'id', e.id,
      'title', e.title,
      'duration_minutes', e.duration_minutes,
      'route_map_url', case when live then e.route_map_url else '' end,
      'updated_at', e.updated_at,
      'places', places_json
    )
  );
end;
$$;

revoke all on function private.build_visitor_session(uuid) from public;
revoke all on function private.build_visitor_session(uuid) from anon, authenticated;

create or replace function public.get_visitor_session(p_run_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, private
as $$
  select private.build_visitor_session(p_run_id);
$$;

revoke all on function public.get_visitor_session(uuid) from public;
grant execute on function public.get_visitor_session(uuid) to anon, authenticated;

-- Лёгкий poll маяка / статуса без полного контента
create or replace function public.get_visitor_run(p_run_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r public.excursion_runs%rowtype;
begin
  select * into r
  from public.excursion_runs
  where id = p_run_id;

  if not found or not public.is_run_reviewable(r) then
    return null;
  end if;

  return jsonb_build_object(
    'id', r.id,
    'excursion_id', r.excursion_id,
    'excursion_title', r.excursion_title,
    'status', r.status,
    'current_place_id', r.current_place_id,
    'started_at', r.started_at,
    'ends_at', r.ends_at,
    'updated_at', r.updated_at
  );
end;
$$;

revoke all on function public.get_visitor_run(uuid) from public;
grant execute on function public.get_visitor_run(uuid) to anon, authenticated;
