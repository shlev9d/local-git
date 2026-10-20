-- Актуальная точка сессии (маяк гида для посетителей).
-- Безопасно выполнять повторно.

alter table public.excursion_runs
  add column if not exists current_place_id uuid
    references public.places (id) on delete set null;

create index if not exists excursion_runs_current_place_id_idx
  on public.excursion_runs (current_place_id);
