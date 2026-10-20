import type { Place, PlacesData } from '@entities/place/model'
import type {
  Excursion,
  ExcursionReview,
  ExcursionReviewRow,
  ExcursionRun,
  ExcursionRunRow,
  ExcursionWithPlacesRow,
  PlaceRow,
  RunEventRow,
  RunTimelineEvent,
} from './types'

export function mapExcursionRunRow(row: ExcursionRunRow): ExcursionRun {
  return {
    id: row.id,
    excursionId: row.excursion_id,
    ownerId: row.owner_id,
    excursionTitle: row.excursion_title,
    status: row.status,
    currentPlaceId: row.current_place_id ?? null,
    startedAt: row.started_at,
    endsAt: row.ends_at,
    updatedAt: row.updated_at,
  }
}

export function mapRunEventRow(row: RunEventRow): RunTimelineEvent {
  return {
    id: row.id,
    runId: row.run_id,
    kind: row.kind,
    placeId: row.place_id,
    placeIndex: row.place_index,
    placeTitle: row.place_title,
    occurredAt: row.occurred_at,
  }
}

export function isRunLive(run: ExcursionRun, now = Date.now()): boolean {
  return run.status === 'active' && new Date(run.endsAt).getTime() > now
}

/** 10 минут после стопа или истечения сессии. */
export const REVIEW_WINDOW_MS = 10 * 60 * 1000

/** Live или недавно завершена (стоп / истечение) — окно для отзыва. */
export function isRunReviewable(run: ExcursionRun, now = Date.now()): boolean {
  if (isRunLive(run, now)) return true
  const endsAt = new Date(run.endsAt).getTime()
  return endsAt > now - REVIEW_WINDOW_MS
}

export function mapReviewRow(row: ExcursionReviewRow): ExcursionReview {
  return {
    id: row.id,
    runId: row.run_id,
    excursionId: row.excursion_id,
    deviceId: row.device_id,
    rating: Number(row.rating),
    comment: row.comment ?? '',
    createdAt: row.created_at,
  }
}

/** Подпись строки отчёта для UI */
export function formatTimelineLabel(event: RunTimelineEvent): string {
  if (event.kind === 'started') return 'Начало'
  if (event.kind === 'stopped') return 'Конец'
  const title = event.placeTitle || 'Точка'
  if (event.placeIndex != null) {
    return `Точка ${event.placeIndex}. ${title}`
  }
  return title
}

function mapPlaceRow(row: PlaceRow): Place {
  const images = [...(row.place_images ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order,
  )
  const links = [...(row.place_links ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order,
  )

  const hintsEmbed = row.place_hints
  const hintsContent = Array.isArray(hintsEmbed)
    ? hintsEmbed[0]?.content
    : hintsEmbed?.content

  return {
    title: row.title,
    link: row.map_link,
    description: row.description,
    hints: hintsContent ?? '',
    sortOrder: row.sort_order,
    images: images.map((img) => ({
      link: img.url,
      title: img.title,
    })),
    links: links.map((link, index) => ({
      id: index + 1,
      title: link.title,
      link: link.url,
    })),
  }
}

export function mapExcursionWithPlaces(row: ExcursionWithPlacesRow): Excursion {
  const places: PlacesData = {}
  const ordered = [...(row.places ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order,
  )
  for (const placeRow of ordered) {
    places[placeRow.id] = mapPlaceRow(placeRow)
  }

  return {
    id: row.id,
    title: row.title,
    durationMinutes: row.duration_minutes,
    routeMapUrl: row.route_map_url ?? '',
    places,
    placesCount: ordered.length,
    updatedAt: row.updated_at,
  }
}

export function mapExcursionListRow(row: {
  id: string
  title: string
  duration_minutes: number
  route_map_url?: string | null
  updated_at: string
  places?: { count: number }[] | null
}): Excursion {
  const placesCount = row.places?.[0]?.count ?? 0
  return {
    id: row.id,
    title: row.title,
    durationMinutes: row.duration_minutes,
    routeMapUrl: row.route_map_url ?? '',
    places: {},
    placesCount,
    updatedAt: row.updated_at,
  }
}
