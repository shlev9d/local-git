import { getSortedPlaces } from '@entities/place/lib'
import {
  removeAllExcursionImages,
  removeUnusedExcursionImages,
} from '@shared/lib/excursion-images'
import { supabase } from '@shared/api/supabase'
import { mapExcursionListRow, mapExcursionWithPlaces } from './mappers'
import type { Excursion, ExcursionWithPlacesRow } from './types'
import {
  asError,
  DEFAULT_DURATION_MINUTES,
  EXCURSION_DETAIL_SELECT,
  requireUserId,
} from './api-shared'

export async function listExcursions(): Promise<Excursion[]> {
  const ownerId = await requireUserId()
  const { data, error } = await supabase
    .from('excursions')
    .select('id, title, duration_minutes, updated_at, places(count)')
    .eq('owner_id', ownerId)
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

/** Все экскурсии владельца с places / hints / images (для bootstrap кабинета). */
export async function listExcursionsFull(): Promise<Excursion[]> {
  const ownerId = await requireUserId()
  const { data, error } = await supabase
    .from('excursions')
    .select(EXCURSION_DETAIL_SELECT)
    .eq('owner_id', ownerId)
    .order('updated_at', { ascending: false })

  if (error) asError(error)
  return (data ?? []).map(row => mapExcursionWithPlaces(row as unknown as ExcursionWithPlacesRow))
}

/** Экскурсия текущего гида (с подсказками). Чужие — всегда null. */
export async function getExcursion(id: string): Promise<Excursion | null> {
  const ownerId = await requireUserId()
  const { data, error } = await supabase
    .from('excursions')
    .select(EXCURSION_DETAIL_SELECT)
    .eq('id', id)
    .eq('owner_id', ownerId)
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
    .eq('owner_id', ownerId)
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
      .eq('owner_id', ownerId)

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
  const ownerId = await requireUserId()
  await removeAllExcursionImages(id)

  const { error } = await supabase
    .from('excursions')
    .delete()
    .eq('id', id)
    .eq('owner_id', ownerId)
  if (error) asError(error)
}
