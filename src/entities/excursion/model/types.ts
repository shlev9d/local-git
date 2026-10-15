import type { PlacesData } from '@entities/place/model'

export type Excursion = {
  id: string
  title: string
  durationMinutes: number
  /** Ссылка на общий маршрут карты; пусто — кнопка в меню скрыта */
  routeMapUrl: string
  places: PlacesData
  /** Число точек (удобно для списка без полной загрузки places) */
  placesCount: number
  updatedAt: string
}

export type ExcursionRunStatus = 'active' | 'stopped'

export type ExcursionRun = {
  id: string
  excursionId: string
  ownerId: string
  excursionTitle: string
  status: ExcursionRunStatus
  startedAt: string
  endsAt: string
  updatedAt: string
}

export type ExcursionRunRow = {
  id: string
  excursion_id: string
  owner_id: string
  excursion_title: string
  status: ExcursionRunStatus
  started_at: string
  ends_at: string
  updated_at: string
}

export type PlaceImageRow = {
  id: string
  place_id: string
  sort_order: number
  url: string
  title: string
}

export type PlaceLinkRow = {
  id: string
  place_id: string
  sort_order: number
  title: string
  url: string
}

export type PlaceRow = {
  id: string
  excursion_id: string
  sort_order: number
  title: string
  map_link: string
  description: string | null
  place_images?: PlaceImageRow[] | null
  place_links?: PlaceLinkRow[] | null
}

export type ExcursionWithPlacesRow = {
  id: string
  title: string
  duration_minutes: number
  route_map_url: string
  owner_id: string
  updated_at: string
  places?: PlaceRow[] | null
}
