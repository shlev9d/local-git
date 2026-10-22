-- Сузить ответ visitor RPC: без owner_id и лишних служебных полей.
-- Безопасно выполнять повторно (create or replace).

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
