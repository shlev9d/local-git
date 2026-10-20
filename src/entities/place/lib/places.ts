import type { Place, PlaceEntry, PlacesData } from '../model/types'

export function getSortedPlaces(data: PlacesData): PlaceEntry[] {
  return Object.entries(data)
    .map(([id, place]) => ({ id, place }))
    .sort((a, b) => a.place.sortOrder - b.place.sortOrder)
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
