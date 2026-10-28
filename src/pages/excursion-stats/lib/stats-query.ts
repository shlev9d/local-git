/** Query списка статистики, который таскаем через location.state. */
export type StatsListQuery = {
  period?: string
  page?: string
}

export type StatsLocationState = {
  statsQuery?: StatsListQuery
}

export function statsQueryFromSearchParams(
  searchParams: URLSearchParams,
): StatsListQuery | undefined {
  const period = searchParams.get('period') ?? undefined
  const page = searchParams.get('page') ?? undefined
  if (!period && !page) return undefined
  return {
    ...(period ? { period } : {}),
    ...(page ? { page } : {}),
  }
}

export function statsLocationState(
  query?: StatsListQuery,
): StatsLocationState | undefined {
  return query ? { statsQuery: query } : undefined
}
