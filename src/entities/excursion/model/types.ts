import type { PlacesData } from '@entities/place/model'

export type Excursion = {
  id: string
  title: string
  durationMinutes: number
  places: PlacesData
  updatedAt: string
}
