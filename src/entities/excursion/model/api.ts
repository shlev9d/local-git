import { createEmptyPlace } from '@entities/place/lib'
import type { PlacesData } from '@entities/place/model'
import { supabase } from '@shared/api/supabase'
import { isRunLive, mapExcursionRow, mapExcursionRunRow } from './mappers'
import type { Excursion, ExcursionRow, ExcursionRun, ExcursionRunRow } from './types'

const DEFAULT_DURATION_MINUTES = 90

function requireUserId(): Promise<string> {
  return supabase.auth.getUser().then(({ data, error }) => {
    if (error || !data.user) {
      throw new Error('Нужна авторизация')
    }
    return data.user.id
  })
}

function asError(error: { message: string } | null): never {
  throw new Error(error?.message ?? 'Ошибка запроса к Supabase')
}

export async function listExcursions(): Promise<Excursion[]> {
  const { data, error } = await supabase
    .from('excursions')
    .select('*')
    .order('updated_at', { ascending: false })

  if (error) asError(error)
  return ((data ?? []) as ExcursionRow[]).map(mapExcursionRow)
}

export async function getExcursion(id: string): Promise<Excursion | null> {
  const { data, error } = await supabase
    .from('excursions')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) asError(error)
  return data ? mapExcursionRow(data as ExcursionRow) : null
}

export async function createExcursion(
  title = 'Новая экскурсия',
): Promise<Excursion> {
  const ownerId = await requireUserId()
  const places: PlacesData = { '1': createEmptyPlace() }

  const { data, error } = await supabase
    .from('excursions')
    .insert({
      title,
      duration_minutes: DEFAULT_DURATION_MINUTES,
      places,
      owner_id: ownerId,
    })
    .select('*')
    .single()

  if (error) asError(error)
  return mapExcursionRow(data as ExcursionRow)
}

export async function saveExcursion(excursion: Excursion): Promise<Excursion> {
  const { data, error } = await supabase
    .from('excursions')
    .update({
      title: excursion.title,
      duration_minutes: excursion.durationMinutes,
      places: excursion.places,
    })
    .eq('id', excursion.id)
    .select('*')
    .single()

  if (error) asError(error)
  return mapExcursionRow(data as ExcursionRow)
}

export async function removeExcursion(id: string): Promise<void> {
  const { error } = await supabase.from('excursions').delete().eq('id', id)
  if (error) asError(error)
}

/** Все живые сессии на сервере (любые владельцы) */
export async function listActiveRuns(): Promise<ExcursionRun[]> {
  const { data, error } = await supabase
    .from('excursion_runs')
    .select('*')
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

/**
 * Запуск: новая публичная сессия.
 * Предыдущие active-раны этой экскурсии у текущего владельца останавливаются.
 */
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

  await supabase
    .from('excursion_runs')
    .update({
      status: 'stopped',
      ends_at: new Date().toISOString(),
    })
    .eq('excursion_id', excursionId)
    .eq('owner_id', ownerId)
    .eq('status', 'active')

  const { data, error } = await supabase
    .from('excursion_runs')
    .insert({
      excursion_id: excursionId,
      owner_id: ownerId,
      excursion_title: excursion.title || 'Без названия',
      status: 'active',
      started_at: new Date(now).toISOString(),
      ends_at: endsAt,
    })
    .select('*')
    .single()

  if (error) asError(error)
  return mapExcursionRunRow(data as ExcursionRunRow)
}

export async function stopExcursionRun(runId: string): Promise<void> {
  const { error } = await supabase
    .from('excursion_runs')
    .update({
      status: 'stopped',
      ends_at: new Date().toISOString(),
    })
    .eq('id', runId)

  if (error) asError(error)
}

/** Контент для посетителя по id публичной сессии */
export async function getExcursionForRun(
  runId: string,
): Promise<{ run: ExcursionRun; excursion: Excursion } | null> {
  const run = await getRun(runId)
  if (!run || !isRunLive(run)) return null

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
