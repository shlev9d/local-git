import { supabase } from '@shared/api/supabase'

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
