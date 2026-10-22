import type { Excursion, ExcursionRun, ExcursionStats } from './types'
import { listExcursionsFull } from './excursions-api'
import { getExcursionStats } from './reviews-api'
import { listActiveRuns } from './runs-api'

export type CabinetBootstrap = {
  excursions: Excursion[]
  activeRuns: ExcursionRun[]
  statsById: Record<string, ExcursionStats>
}

/** Полный снимок кабинета: экскурсии + active runs + stats по каждой. */
export async function bootstrapCabinet(): Promise<CabinetBootstrap> {
  const [excursions, activeRuns] = await Promise.all([listExcursionsFull(), listActiveRuns()])

  const statsEntries = await Promise.all(
    excursions.map(async excursion => {
      const stats = await getExcursionStats(excursion.id)
      return [excursion.id, stats] as const
    }),
  )

  return {
    excursions,
    activeRuns,
    statsById: Object.fromEntries(statsEntries),
  }
}
