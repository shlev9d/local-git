-- Исправление: anon не мог «увидеть» свою строку в visitors при проверке отзыва
-- (review_insert_allowed был SECURITY INVOKER → exists(visitors) всегда false).
-- Безопасно выполнять повторно.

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
