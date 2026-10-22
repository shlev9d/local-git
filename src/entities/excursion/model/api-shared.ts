import { supabase } from '@shared/api/supabase'
import type { Excursion, ExcursionWithPlacesRow } from './types'
import { mapExcursionWithPlaces } from './mappers'

export const DEFAULT_DURATION_MINUTES = 90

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
export const EXCURSION_DETAIL_SELECT = `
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
export const EXCURSION_PUBLIC_SELECT = `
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

export function requireUserId(): Promise<string> {
  return supabase.auth.getUser().then(({ data, error }) => {
    if (error || !data.user) {
      throw new Error('Нужна авторизация')
    }
    return data.user.id
  })
}

export function asError(error: { message: string } | null): never {
  throw new Error(error?.message ?? 'Ошибка запроса к Supabase')
}

/** Публичное чтение без колонки hints (visitor). */
export async function getExcursionPublic(id: string): Promise<Excursion | null> {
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

/** Только заголовок — после конца контент точек недоступен. */
export async function getExcursionPublicMeta(id: string): Promise<Excursion | null> {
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
