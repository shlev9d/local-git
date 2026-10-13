import type { Place, PlaceEntry, PlacesData } from '../model/types'

export function getSortedPlaces(data: PlacesData): PlaceEntry[] {
  return Object.entries(data)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([id, place]) => ({ id, place }))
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

export function createEmptyPlace(): Place {
  return {
    title: '',
    link: '',
    images: [],
    description: null,
    links: [],
  }
}

export function nextPlaceId(places: PlacesData): string {
  const max = Object.keys(places).reduce((acc, key) => {
    const n = Number(key)
    return Number.isFinite(n) ? Math.max(acc, n) : acc
  }, 0)
  return String(max + 1)
}
