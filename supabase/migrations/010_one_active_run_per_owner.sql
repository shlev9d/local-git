-- Одна active-сессия на гида (owner_id).
-- Перед индексом: лишние active стопаем (предпочитаем live + свежий started_at).

with ranked as (
  select
    id,
    row_number() over (
      partition by owner_id
      order by
        (ends_at > now()) desc,
        started_at desc
    ) as rn
  from public.excursion_runs
  where status = 'active'
)
update public.excursion_runs r
set
  status = 'stopped',
  ends_at = least(r.ends_at, now())
from ranked
where r.id = ranked.id
  and ranked.rn > 1;

create unique index if not exists excursion_runs_one_active_per_owner_idx
  on public.excursion_runs (owner_id)
  where status = 'active';
