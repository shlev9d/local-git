import type { PlacesData } from '@entities/place/model'

export type Excursion = {
  id: string
  title: string
  durationMinutes: number
  places: PlacesData
  updatedAt: string
}

export type ExcursionRunStatus = 'active' | 'stopped'

/** Публичная сессия запуска — URL /e/{id} */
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

export type ExcursionRow = {
  id: string
  title: string
  duration_minutes: number
  places: PlacesData
  owner_id: string
  updated_at: string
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
