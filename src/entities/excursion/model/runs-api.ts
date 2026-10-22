import { getSortedPlaces } from '@entities/place/lib'
import { supabase } from '@shared/api/supabase'
import {
  isRunLive,
  isRunReviewable,
  mapExcursionRunRow,
  mapRunEventRow,
} from './mappers'
import type {
  Excursion,
  ExcursionRun,
  ExcursionRunRow,
  RunEventRow,
  RunTimelineEvent,
} from './types'
import {
  asError,
  getExcursionPublic,
  getExcursionPublicMeta,
  requireUserId,
} from './api-shared'
import { getExcursion } from './excursions-api'

export async function listActiveRuns(): Promise<ExcursionRun[]> {
  const ownerId = await requireUserId()
  const { data, error } = await supabase
    .from('excursion_runs')
    .select('*')
    .eq('owner_id', ownerId)
    .eq('status', 'active')
    .gt('ends_at', new Date().toISOString())
    .order('started_at', { ascending: false })

  if (error) asError(error)
  return ((data ?? []) as ExcursionRunRow[])
    .map(mapExcursionRunRow)
    .filter((run) => isRunLive(run))
}

export async function getRun(runId: string): Promise<ExcursionRun | null> {
  const { data, error } = await supabase
    .from('excursion_runs')
    .select('*')
    .eq('id', runId)
    .maybeSingle()

  if (error) asError(error)
  return data ? mapExcursionRunRow(data as ExcursionRunRow) : null
}

export async function getActiveRunForExcursion(
  excursionId: string,
): Promise<ExcursionRun | null> {
  const { data, error } = await supabase
    .from('excursion_runs')
    .select('*')
    .eq('excursion_id', excursionId)
    .eq('status', 'active')
    .gt('ends_at', new Date().toISOString())
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) asError(error)
  return data ? mapExcursionRunRow(data as ExcursionRunRow) : null
}

async function insertRunEvent(input: {
  runId: string
  kind: 'started' | 'place' | 'stopped'
  placeId?: string | null
  placeIndex?: number | null
  placeTitle?: string
  occurredAt?: string
}): Promise<void> {
  const { error } = await supabase.from('excursion_run_events').insert({
    run_id: input.runId,
    kind: input.kind,
    place_id: input.placeId ?? null,
    place_index: input.placeIndex ?? null,
    place_title: input.placeTitle ?? '',
    occurred_at: input.occurredAt ?? new Date().toISOString(),
  })
  if (error) asError(error)
}

export async function startExcursion(excursionId: string): Promise<ExcursionRun> {
  const ownerId = await requireUserId()
  const excursion = await getExcursion(excursionId)
  if (!excursion) {
    throw new Error('Экскурсия не найдена')
  }

  const now = Date.now()
  const endsAt = new Date(
    now + excursion.durationMinutes * 60_000,
  ).toISOString()

  // Одна active-сессия на гида: стопаем все свои active перед insert
  await supabase
    .from('excursion_runs')
    .update({
      status: 'stopped',
      ends_at: new Date().toISOString(),
    })
    .eq('owner_id', ownerId)
    .eq('status', 'active')

  const first = getSortedPlaces(excursion.places)[0]
  const startedAt = new Date(now).toISOString()
  const { data, error } = await supabase
    .from('excursion_runs')
    .insert({
      excursion_id: excursionId,
      owner_id: ownerId,
      excursion_title: excursion.title || 'Без названия',
      status: 'active',
      current_place_id: first?.id ?? null,
      started_at: startedAt,
      ends_at: endsAt,
    })
    .select('*')
    .single()

  if (error) {
    // unique (owner_id) where status = active — гонка двух вкладок
    if (error.code === '23505') {
      throw new Error('Уже есть активная сессия')
    }
    asError(error)
  }

  const run = mapExcursionRunRow(data as ExcursionRunRow)
  await insertRunEvent({
    runId: run.id,
    kind: 'started',
    occurredAt: startedAt,
  })

  if (first) {
    await insertRunEvent({
      runId: run.id,
      kind: 'place',
      placeId: first.id,
      placeIndex: 1,
      placeTitle: first.place.title || 'Точка',
      occurredAt: startedAt,
    })
  }

  return run
}

export async function listRunTimeline(
  runId: string,
): Promise<RunTimelineEvent[]> {
  const { data, error } = await supabase
    .from('excursion_run_events')
    .select('*')
    .eq('run_id', runId)
    .order('occurred_at', { ascending: true })
    .order('id', { ascending: true })

  if (error) asError(error)
  return ((data ?? []) as RunEventRow[]).map(mapRunEventRow)
}

/** Фиксирует переход гида на точку (меню или «Дальше») + маяк для visitor. */
export async function recordGuidePlaceArrival(
  runId: string,
  place: { id: string; title: string; index: number },
): Promise<void> {
  const { error: updateError } = await supabase
    .from('excursion_runs')
    .update({ current_place_id: place.id })
    .eq('id', runId)

  if (updateError) asError(updateError)

  await insertRunEvent({
    runId,
    kind: 'place',
    placeId: place.id,
    placeIndex: place.index,
    placeTitle: place.title || 'Точка',
  })
}

export async function stopExcursionRun(
  runId: string,
): Promise<RunTimelineEvent[]> {
  const endedAt = new Date().toISOString()
  await insertRunEvent({
    runId,
    kind: 'stopped',
    occurredAt: endedAt,
  })

  const { error } = await supabase
    .from('excursion_runs')
    .update({
      status: 'stopped',
      ends_at: endedAt,
    })
    .eq('id', runId)

  if (error) asError(error)
  return listRunTimeline(runId)
}

export async function getExcursionForRun(
  runId: string,
): Promise<{ run: ExcursionRun; excursion: Excursion } | null> {
  const session = await getVisitorSession(runId)
  if (!session?.live) return null
  return { run: session.run, excursion: session.excursion }
}

/** Visitor: live (с контентом) или 10 мин после конца (только отзыв). */
export async function getVisitorSession(
  runId: string,
): Promise<{ run: ExcursionRun; excursion: Excursion; live: boolean } | null> {
  const run = await getRun(runId)
  if (!run || !isRunReviewable(run)) return null

  const live = isRunLive(run)
  const excursion = live
    ? await getExcursionPublic(run.excursionId)
    : await getExcursionPublicMeta(run.excursionId)

  if (!excursion) return null

  return { run, excursion, live }
}

/** Экран гида: свой live-run + экскурсия с подсказками. */
export async function getGuideRunPayload(
  runId: string,
): Promise<{ run: ExcursionRun; excursion: Excursion } | null> {
  const ownerId = await requireUserId()
  const run = await getRun(runId)
  if (!run || run.ownerId !== ownerId) return null
  if (!isRunLive(run)) return null

  const excursion = await getExcursion(run.excursionId)
  if (!excursion) return null

  return { run, excursion }
}

export function subscribeRun(
  runId: string,
  onChange: (run: ExcursionRun | null) => void,
): () => void {
  const channel = supabase
    .channel(`run:${runId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'excursion_runs',
        filter: `id=eq.${runId}`,
      },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          onChange(null)
          return
        }
        const row = payload.new as ExcursionRunRow
        onChange(mapExcursionRunRow(row))
      },
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
