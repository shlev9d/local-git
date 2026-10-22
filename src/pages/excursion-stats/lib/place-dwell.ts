import type { ExcursionRunReport, RunTimelineEvent } from '@entities/excursion'
import type { PlaceEntry } from '@entities/place/model'

export type PlaceDwellStat = {
  placeId: string
  title: string
  samples: number
  avgMs: number | null
  minMs: number | null
  maxMs: number | null
}

/** Время на точке в одном запуске: до следующего события таймлайна. */
function dwellMsByPlaceId(events: RunTimelineEvent[]): Map<string, number> {
  const sorted = [...events].sort((a, b) => {
    const ta = new Date(a.occurredAt).getTime()
    const tb = new Date(b.occurredAt).getTime()
    if (ta !== tb) return ta - tb
    return a.id.localeCompare(b.id)
  })

  const dwells = new Map<string, number>()
  for (let i = 0; i < sorted.length; i++) {
    const event = sorted[i]
    if (event.kind !== 'place' || !event.placeId) continue
    const next = sorted[i + 1]
    if (!next) continue
    const ms = new Date(next.occurredAt).getTime() - new Date(event.occurredAt).getTime()
    if (!Number.isFinite(ms) || ms < 0) continue
    dwells.set(event.placeId, (dwells.get(event.placeId) ?? 0) + ms)
  }
  return dwells
}

/** Avg / min / max времени на каждой точке по завершённым запускам. */
export function buildPlaceDwellStats(
  places: PlaceEntry[],
  reports: ExcursionRunReport[],
): PlaceDwellStat[] {
  const samplesByPlace = new Map<string, number[]>()

  for (const report of reports) {
    const dwells = dwellMsByPlaceId(report.events)
    for (const [placeId, ms] of dwells) {
      const list = samplesByPlace.get(placeId) ?? []
      list.push(ms)
      samplesByPlace.set(placeId, list)
    }
  }

  return places.map(({ id, place }) => {
    const samples = samplesByPlace.get(id) ?? []
    if (samples.length === 0) {
      return {
        placeId: id,
        title: place.title || 'Без названия',
        samples: 0,
        avgMs: null,
        minMs: null,
        maxMs: null,
      }
    }
    const sum = samples.reduce((acc, ms) => acc + ms, 0)
    return {
      placeId: id,
      title: place.title || 'Без названия',
      samples: samples.length,
      avgMs: Math.round(sum / samples.length),
      minMs: Math.min(...samples),
      maxMs: Math.max(...samples),
    }
  })
}
