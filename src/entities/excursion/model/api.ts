import { getSortedPlaces } from '@entities/place/lib'
import {
  removeAllExcursionImages,
  removeUnusedExcursionImages,
} from '@shared/lib/excursion-images'
import { supabase } from '@shared/api/supabase'
import {
  isRunLive,
  mapExcursionListRow,
  mapExcursionRunRow,
  mapExcursionWithPlaces,
} from './mappers'
import type {
  Excursion,
  ExcursionRun,
  ExcursionRunRow,
  ExcursionWithPlacesRow,
} from './types'

const DEFAULT_DURATION_MINUTES = 90

const EXCURSION_DETAIL_SELECT = `
  id,
  title,
  duration_minutes,
  route_map_url,
  owner_id,
  updated_at,
  places (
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
