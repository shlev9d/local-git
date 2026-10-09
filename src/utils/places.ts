import type { PlaceEntry, PlacesData } from '../types'

export function getSortedPlaces(data: PlacesData): PlaceEntry[] {
  return Object.entries(data)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([id, place]) => ({ id, place }))
}

export function placeAnchorId(id: string): string {
  return `place-${id}`
}

export function assetUrl(path: string): string {
  if (path.startsWith('http') || path.startsWith('/')) return path
  return `/${path}`
}

export function isExternalUrl(value: string): boolean {
  return /^https?:\/\//i.test(value)
}
