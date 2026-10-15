import { createEmptyPlace } from '@entities/place/lib'
import type { Excursion } from '../model/types'

const DEFAULT_DURATION_MINUTES = 90

/** Черновик только в памяти — в БД попадает при первом saveExcursion. */
export function createLocalDraft(): Excursion {
  const placeId = crypto.randomUUID()
  return {
    id: crypto.randomUUID(),
    title: 'Новая экскурсия',
    durationMinutes: DEFAULT_DURATION_MINUTES,
    routeMapUrl: '',
    places: {
      [placeId]: createEmptyPlace(0),
    },
    placesCount: 1,
    updatedAt: new Date().toISOString(),
  }
}
