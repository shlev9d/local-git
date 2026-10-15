import type { PlacesData } from '@entities/place/model'
import type {
  Excursion,
  ExcursionRow,
  ExcursionRun,
  ExcursionRunRow,
} from './types'

export function mapExcursionRow(row: ExcursionRow): Excursion {
  return {
    id: row.id,
    title: row.title,
    durationMinutes: row.duration_minutes,
    places: (row.places ?? {}) as PlacesData,
    updatedAt: row.updated_at,
  }
}

export function mapExcursionRunRow(row: ExcursionRunRow): ExcursionRun {
  return {
    id: row.id,
    excursionId: row.excursion_id,
    ownerId: row.owner_id,
    excursionTitle: row.excursion_title,
    status: row.status,
    startedAt: row.started_at,
    endsAt: row.ends_at,
    updatedAt: row.updated_at,
  }
}

export function isRunLive(run: ExcursionRun, now = Date.now()): boolean {
  return run.status === 'active' && new Date(run.endsAt).getTime() > now
}
