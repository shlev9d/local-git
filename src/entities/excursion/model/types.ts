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
  /** Пусто у visitor RPC (owner_id не отдаём). */
  ownerId: string
  excursionTitle: string
  status: ExcursionRunStatus
  /** Актуальная точка группы (гид); null — ещё не задана */
  currentPlaceId: string | null
  startedAt: string
  endsAt: string
  updatedAt: string
}

export type ExcursionRunRow = {
  id: string
  excursion_id: string
  owner_id?: string
  excursion_title: string
  status: ExcursionRunStatus
  current_place_id: string | null
  started_at: string
  ends_at: string
  updated_at: string
}

export type RunEventKind = 'started' | 'place' | 'stopped'

export type RunTimelineEvent = {
  id: string
  runId: string
  kind: RunEventKind
  placeId: string | null
  placeIndex: number | null
  placeTitle: string
  occurredAt: string
}

/** Завершённая сессия с таймлайном для списка отчётов */
export type ExcursionRunReport = {
  run: ExcursionRun
  events: RunTimelineEvent[]
  visitorCount: number
}

export type ExcursionReview = {
  id: string
  runId: string
  excursionId: string
  deviceId: string
  rating: number
  comment: string
  createdAt: string
}

export type ExcursionReviewRow = {
  id: string
  run_id: string
  excursion_id: string
  device_id: string
  rating: number
  comment: string
  created_at: string
}

export type ExcursionStats = {
  reports: ExcursionRunReport[]
  reviews: ExcursionReview[]
  totalVisitors: number
  averageRating: number | null
}

export type RunEventRow = {
  id: string
  run_id: string
  kind: RunEventKind
  place_id: string | null
  place_index: number | null
  place_title: string
  occurred_at: string
}

export type PlaceImageRow = {
  id?: string
  place_id?: string
  sort_order: number
  url: string
  title: string
}

export type PlaceLinkRow = {
  id?: string
  place_id?: string
  sort_order: number
  title: string
  url: string
}

export type PlaceRow = {
  id: string
  excursion_id?: string
  sort_order: number
  title: string
  map_link: string
  description: string | null
  /** Только у владельца; у visitor отсутствует */
  place_hints?: { content: string } | { content: string }[] | null
  place_images?: PlaceImageRow[] | null
  place_links?: PlaceLinkRow[] | null
}

export type ExcursionWithPlacesRow = {
  id: string
  title: string
  duration_minutes: number
  route_map_url: string
  owner_id?: string
  updated_at: string
  places?: PlaceRow[] | null
}
