import { getSortedPlaces } from '@entities/place/lib'
import {
  removeAllExcursionImages,
  removeUnusedExcursionImages,
} from '@shared/lib/excursion-images'
import { supabase } from '@shared/api/supabase'
import { getOrCreateDeviceId } from '@shared/lib/device-id'
import {
  isRunLive,
  isRunReviewable,
  mapExcursionListRow,
  mapExcursionRunRow,
  mapExcursionWithPlaces,
  mapReviewRow,
  mapRunEventRow,
} from './mappers'
import type {
  Excursion,
  ExcursionReview,
  ExcursionReviewRow,
  ExcursionRun,
  ExcursionRunReport,
  ExcursionRunRow,
  ExcursionStats,
  ExcursionWithPlacesRow,
  RunEventRow,
  RunTimelineEvent,
} from './types'

const DEFAULT_DURATION_MINUTES = 90

const PLACE_PUBLIC_FIELDS = `
    id,
    excursion_id,
    sort_order,
    title,
    map_link,
    description,
    place_images (
      id,
      place_id,
      sort_order,
      url,
      title
    ),
    place_links (
      id,
      place_id,
      sort_order,
      title,
      url
    )
`

/** С place_hints — только владелец (RLS); для кабинета / экрана гида */
const EXCURSION_DETAIL_SELECT = `
  id,
  title,
  duration_minutes,
  route_map_url,
  owner_id,
  updated_at,
  places (
    ${PLACE_PUBLIC_FIELDS},
    place_hints ( content )
  )
`

/** Без подсказок — для посетителя (таблица place_hints ему недоступна) */
const EXCURSION_PUBLIC_SELECT = `
  id,
  title,
  duration_minutes,
  route_map_url,
  owner_id,
  updated_at,
  places (
    ${PLACE_PUBLIC_FIELDS}
  )
`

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
    .select('id, title, duration_minutes, updated_at, places(count)')
    .order('updated_at', { ascending: false })

  if (error) asError(error)
  return (data ?? []).map((row) =>
    mapExcursionListRow(
      row as {
        id: string
        title: string
        duration_minutes: number
        updated_at: string
        places?: { count: number }[] | null
      },
    ),
  )
}

export async function getExcursion(id: string): Promise<Excursion | null> {
  const { data, error } = await supabase
    .from('excursions')
    .select(EXCURSION_DETAIL_SELECT)
    .eq('id', id)
    .maybeSingle()

  if (error) asError(error)
  return data
    ? mapExcursionWithPlaces(data as unknown as ExcursionWithPlacesRow)
    : null
}

/** Публичное чтение без колонки hints (visitor). */
async function getExcursionPublic(id: string): Promise<Excursion | null> {
  const { data, error } = await supabase
    .from('excursions')
    .select(EXCURSION_PUBLIC_SELECT)
    .eq('id', id)
    .maybeSingle()

  if (error) asError(error)
  return data
    ? mapExcursionWithPlaces(data as unknown as ExcursionWithPlacesRow)
    : null
}

async function syncPlaces(excursion: Excursion): Promise<void> {
  const ordered = getSortedPlaces(excursion.places)
  const keepIds = ordered.map((item) => item.id)

  const { data: existingPlaces, error: existingError } = await supabase
    .from('places')
    .select('id')
    .eq('excursion_id', excursion.id)

  if (existingError) asError(existingError)

  const existingIds = (existingPlaces ?? []).map((row) => row.id as string)
  const toDelete = existingIds.filter((id) => !keepIds.includes(id))

  if (toDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('places')
      .delete()
      .in('id', toDelete)
    if (deleteError) asError(deleteError)
  }

  for (const [index, { id: placeId, place }] of ordered.entries()) {
    const sortOrder = place.sortOrder ?? index

    const { error: upsertError } = await supabase.from('places').upsert({
      id: placeId,
      excursion_id: excursion.id,
      sort_order: sortOrder,
      title: place.title,
      map_link: place.link,
      description: place.description,
    })

    if (upsertError) asError(upsertError)

    const { error: hintsError } = await supabase.from('place_hints').upsert({
      place_id: placeId,
      content: place.hints ?? '',
    })
    if (hintsError) asError(hintsError)

    const { error: clearImagesError } = await supabase
      .from('place_images')
      .delete()
      .eq('place_id', placeId)
    if (clearImagesError) asError(clearImagesError)

    const { error: clearLinksError } = await supabase
      .from('place_links')
      .delete()
      .eq('place_id', placeId)
    if (clearLinksError) asError(clearLinksError)

    if (place.images.length > 0) {
      const { error: imagesError } = await supabase.from('place_images').insert(
        place.images.map((image, imageIndex) => ({
          place_id: placeId,
          sort_order: imageIndex,
          url: image.link,
          title: image.title,
        })),
      )
      if (imagesError) asError(imagesError)
    }

    if (place.links.length > 0) {
      const { error: linksError } = await supabase.from('place_links').insert(
        place.links.map((link, linkIndex) => ({
          place_id: placeId,
          sort_order: linkIndex,
          title: link.title,
          url: link.link,
        })),
      )
      if (linksError) asError(linksError)
    }
  }

  const keepUrls = ordered.flatMap(({ place }) =>
    place.images.map((image) => image.link).filter(Boolean),
  )
  await removeUnusedExcursionImages(excursion.id, keepUrls)
}

/**
 * Сохраняет экскурсию целиком.
 * Если строки ещё нет (черновик с /new) — insert с клиентским id.
 */
export async function saveExcursion(excursion: Excursion): Promise<Excursion> {
  const ownerId = await requireUserId()

  const { data: existing, error: lookupError } = await supabase
    .from('excursions')
    .select('id')
    .eq('id', excursion.id)
    .maybeSingle()

  if (lookupError) asError(lookupError)

  if (!existing) {
    const { error: insertError } = await supabase.from('excursions').insert({
      id: excursion.id,
      title: excursion.title,
      duration_minutes: excursion.durationMinutes || DEFAULT_DURATION_MINUTES,
      route_map_url: excursion.routeMapUrl.trim(),
      owner_id: ownerId,
    })
    if (insertError) asError(insertError)
  } else {
    const { error: metaError } = await supabase
      .from('excursions')
      .update({
        title: excursion.title,
        duration_minutes: excursion.durationMinutes,
        route_map_url: excursion.routeMapUrl.trim(),
      })
      .eq('id', excursion.id)

    if (metaError) asError(metaError)
  }

  await syncPlaces(excursion)

  const saved = await getExcursion(excursion.id)
  if (!saved) {
    throw new Error('Не удалось загрузить сохранённую экскурсию')
  }
  return saved
}

export async function removeExcursion(id: string): Promise<void> {
  await removeAllExcursionImages(id)

  const { error } = await supabase.from('excursions').delete().eq('id', id)
  if (error) asError(error)
}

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

export async function getExcursionStats(
  excursionId: string,
): Promise<ExcursionStats> {
  const ownerId = await requireUserId()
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

/** Только заголовок — после конца контент точек недоступен. */
async function getExcursionPublicMeta(
  id: string,
): Promise<Excursion | null> {
  const { data, error } = await supabase
    .from('excursions')
    .select('id, title, duration_minutes, route_map_url, updated_at')
    .eq('id', id)
    .maybeSingle()

  if (error) asError(error)
  if (!data) return null

  return {
    id: data.id as string,
    title: (data.title as string) ?? '',
    durationMinutes: Number(data.duration_minutes) || 0,
    routeMapUrl: (data.route_map_url as string) ?? '',
    places: {},
    placesCount: 0,
    updatedAt: data.updated_at as string,
  }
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
