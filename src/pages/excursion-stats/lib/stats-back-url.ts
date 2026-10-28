import { paths } from '@shared/routing/paths'
import type { StatsListQuery } from './stats-query'

/** URL списка статистики (с query) или кабинет, если id нет. */
export function statsListBackUrl(
  id: string | undefined,
  query?: StatsListQuery,
): string {
  if (!id) return paths.cabinet.root.url()
  return paths.cabinet.excursions.stats.root.url({ id }, query)
}
