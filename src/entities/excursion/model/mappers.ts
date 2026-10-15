import type { Place, PlacesData } from '@entities/place/model'
import type {
  Excursion,
  ExcursionRun,
  ExcursionRunRow,
  ExcursionWithPlacesRow,
  PlaceRow,
} from './types'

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

function mapPlaceRow(row: PlaceRow): Place {
  const images = [...(row.place_images ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order,
  )
  const links = [...(row.place_links ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order,
  )

  return {
    title: row.title,
    link: row.map_link,
    description: row.description,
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
