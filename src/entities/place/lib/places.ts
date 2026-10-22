import { warmImageUrlGroups } from '@shared/lib/preload-images'
import type { Place, PlaceEntry, PlacesData } from '../model/types'

export function getSortedPlaces(data: PlacesData): PlaceEntry[] {
  return Object.entries(data)
    .map(([id, place]) => ({ id, place }))
    .sort((a, b) => a.place.sortOrder - b.place.sortOrder)
}

export function imageUrlsFromPlace(place: Place): string[] {
  return place.images
    .map((image) => image.link?.trim())
    .filter((link): link is string => Boolean(link))
    .map((link) => assetUrl(link))
}

/** Группы URL: сначала приоритетная точка, дальше по кругу маршрута. */
export function excursionImageUrlGroups(
  places: PlaceEntry[],
  priorityPlaceId: string | null,
): string[][] {
  if (places.length === 0) return []
  const startIndex = Math.max(
    0,
    places.findIndex((entry) => entry.id === priorityPlaceId),
  )
  const ordered = [...places.slice(startIndex), ...places.slice(0, startIndex)]
  return ordered.map((entry) => imageUrlsFromPlace(entry.place))
}

/**
 * Ждёт фото приоритетной точки (или timeout), остальное — в фоне.
 */
export async function warmExcursionImages(
  places: PlaceEntry[],
  priorityPlaceId: string | null,
  options?: { timeoutMs?: number; signal?: AbortSignal },
): Promise<void> {
  return warmImageUrlGroups(
    excursionImageUrlGroups(places, priorityPlaceId),
    options,
  )
}

export function placeAnchorId(id: string): string {
  return `place-${id}`
}

export function assetUrl(path: string): string {
  if (
    path.startsWith('http') ||
    path.startsWith('/') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path
  }
  return `/${path}`
}

export function isExternalUrl(value: string): boolean {
  return /^https?:\/\//i.test(value)
}

export function createEmptyPlace(sortOrder = 0): Place {
  return {
    title: '',
    link: '',
    images: [],
    description: null,
    hints: '',
    links: [],
    sortOrder,
  }
}

/** Новый id точки (uuid) */
export function nextPlaceId(): string {
  return crypto.randomUUID()
}

export function nextSortOrder(places: PlacesData): number {
  return (
    Object.values(places).reduce(
      (max, place) => Math.max(max, place.sortOrder),
      -1,
    ) + 1
  )
}
