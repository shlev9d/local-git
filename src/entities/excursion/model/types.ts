import type { PlacesData } from '@entities/place'

export type Excursion = {
  id: string
  title: string
  durationMinutes: number
  places: PlacesData
  updatedAt: string
}
