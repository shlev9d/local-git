import { supabase } from '@shared/api/supabase'
import { getOrCreateDeviceId } from '@shared/lib/device-id'
import { mapExcursionRunRow, mapReviewRow, mapRunEventRow } from './mappers'
import type {
  ExcursionReview,
  ExcursionReviewRow,
  ExcursionRunReport,
  ExcursionRunRow,
  ExcursionStats,
  RunEventRow,
  RunTimelineEvent,
} from './types'
import { asError, requireUserId } from './api-shared'
import { getExcursion } from './excursions-api'

async function countVisitorsByRunIds(
  runIds: string[],
): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  if (runIds.length === 0) return counts

  const { data, error } = await supabase
    .from('excursion_run_visitors')
    .select('run_id')
    .in('run_id', runIds)

  if (error) asError(error)
  for (const row of data ?? []) {
    const id = row.run_id as string
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
}

/** Завершённые сессии экскурсии с таймлайном (отчёты для владельца). */
export async function listExcursionReports(
  excursionId: string,
): Promise<ExcursionRunReport[]> {
  const ownerId = await requireUserId()

  const { data: runsData, error: runsError } = await supabase
    .from('excursion_runs')
    .select('*')
    .eq('excursion_id', excursionId)
    .eq('owner_id', ownerId)
    .eq('status', 'stopped')
    .order('started_at', { ascending: false })

  if (runsError) asError(runsError)

  const runs = ((runsData ?? []) as ExcursionRunRow[]).map(mapExcursionRunRow)
  if (runs.length === 0) return []

  const runIds = runs.map((run) => run.id)
  const { data: eventsData, error: eventsError } = await supabase
    .from('excursion_run_events')
    .select('*')
    .in('run_id', runIds)
    .order('occurred_at', { ascending: true })
    .order('id', { ascending: true })

  if (eventsError) asError(eventsError)

  const eventsByRun = new Map<string, RunTimelineEvent[]>()
  for (const row of (eventsData ?? []) as RunEventRow[]) {
    const event = mapRunEventRow(row)
    const list = eventsByRun.get(event.runId) ?? []
    list.push(event)
    eventsByRun.set(event.runId, list)
  }

  const visitorCounts = await countVisitorsByRunIds(runIds)

  return runs.map((run) => ({
    run,
    events: eventsByRun.get(run.id) ?? [],
    visitorCount: visitorCounts.get(run.id) ?? 0,
  }))
}

export async function listExcursionReviews(
  excursionId: string,
): Promise<ExcursionReview[]> {
  await requireUserId()
  const { data, error } = await supabase
    .from('excursion_reviews')
    .select('*')
    .eq('excursion_id', excursionId)
    .order('created_at', { ascending: false })

  if (error) asError(error)
  return ((data ?? []) as ExcursionReviewRow[]).map(mapReviewRow)
}

export async function getExcursionStats(
  excursionId: string,
): Promise<ExcursionStats> {
  const ownerId = await requireUserId()
  // Чужие экскурсии (live/reviewable по RLS) в статистику гида не пускаем
  const own = await getExcursion(excursionId)
  if (!own) {
    return {
      reports: [],
      reviews: [],
      totalVisitors: 0,
      averageRating: null,
    }
  }

  const [reports, reviews] = await Promise.all([
    listExcursionReports(excursionId),
    listExcursionReviews(excursionId),
  ])

  const { data: runRows, error: runsError } = await supabase
    .from('excursion_runs')
    .select('id')
    .eq('excursion_id', excursionId)
    .eq('owner_id', ownerId)

  if (runsError) asError(runsError)

  const runIds = (runRows ?? []).map((row) => row.id as string)
  let totalVisitors = 0

  if (runIds.length > 0) {
    const { data: visitorRows, error: visitorError } = await supabase
      .from('excursion_run_visitors')
      .select('device_id')
      .in('run_id', runIds)

    if (visitorError) asError(visitorError)
    totalVisitors = new Set(
      (visitorRows ?? []).map((row) => row.device_id as string),
    ).size
  }

  const averageRating =
    reviews.length === 0
      ? null
      : Math.round(
          (reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length) *
            10,
        ) / 10

  return {
    reports,
    reviews,
    totalVisitors,
    averageRating,
  }
}

/**
 * Учёт уникального устройства на live-сессии (нужен для отзыва).
 * Plain insert: у anon нет SELECT на visitors — upsert часто падает.
 */
export async function touchRunVisitor(runId: string): Promise<void> {
  const deviceId = getOrCreateDeviceId()
  const now = new Date().toISOString()

  const { error: insertError } = await supabase
    .from('excursion_run_visitors')
    .insert({
      run_id: runId,
      device_id: deviceId,
      first_seen_at: now,
      last_seen_at: now,
    })

  if (!insertError) return

  if (insertError.code !== '23505') asError(insertError)

  const { error: updateError } = await supabase
    .from('excursion_run_visitors')
    .update({ last_seen_at: now })
    .eq('run_id', runId)
    .eq('device_id', deviceId)

  if (updateError) asError(updateError)
}

export async function submitRunReview(input: {
  runId: string
  excursionId: string
  rating: number
  comment: string
}): Promise<void> {
  // Пока live — дописать визит (если ещё не успели на загрузке страницы)
  try {
    await touchRunVisitor(input.runId)
  } catch {
    // после стопа insert посетителя запрещён — нужна запись с live
  }

  const deviceId = getOrCreateDeviceId()
  const rating = Math.round(input.rating * 2) / 2
  if (rating < 0 || rating > 5) {
    throw new Error('Оценка должна быть от 0 до 5')
  }
  const comment = input.comment.trim().slice(0, 500)

  const { error } = await supabase.from('excursion_reviews').insert({
    run_id: input.runId,
    excursion_id: input.excursionId,
    device_id: deviceId,
    rating,
    comment,
  })

  if (error) {
    if (error.code === '23505') {
      throw new Error('Вы уже оставили отзыв для этой сессии')
    }
    if (error.code === '42501' || /policy|row-level security/i.test(error.message)) {
      throw new Error(
        'Отзыв доступен только участникам экскурсии и в течение 10 минут после окончания',
      )
    }
    asError(error)
  }
}
