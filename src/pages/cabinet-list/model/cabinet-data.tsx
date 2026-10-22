import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import {
  bootstrapCabinet,
  type Excursion,
  type ExcursionRun,
  type ExcursionStats,
} from '@entities/excursion'
import { PageLoading } from '@shared/ui/page-loading'

type CabinetDataContextValue = {
  excursions: Excursion[]
  activeRuns: ExcursionRun[]
  statsById: Record<string, ExcursionStats>
  ready: boolean
  error: string | null
  setError: Dispatch<SetStateAction<string | null>>
  setActiveRuns: Dispatch<SetStateAction<ExcursionRun[]>>
  upsertExcursion: (excursion: Excursion) => void
  removeExcursionLocal: (id: string) => void
  refresh: () => Promise<void>
}

const CabinetDataContext = createContext<CabinetDataContextValue | null>(null)

export function CabinetDataProvider({ children }: { children: ReactNode }) {
  const [excursions, setExcursions] = useState<Excursion[]>([])
  const [activeRuns, setActiveRuns] = useState<ExcursionRun[]>([])
  const [statsById, setStatsById] = useState<Record<string, ExcursionStats>>({})
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function refresh() {
    const data = await bootstrapCabinet()
    setExcursions(data.excursions)
    setActiveRuns(data.activeRuns)
    setStatsById(data.statsById)
    setReady(true)
  }

  function upsertExcursion(excursion: Excursion) {
    setExcursions(prev => {
      const without = prev.filter(item => item.id !== excursion.id)
      return [excursion, ...without].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
    })
    setStatsById(prev => (prev[excursion.id] ? prev : { ...prev, [excursion.id]: emptyStats() }))
  }

  function removeExcursionLocal(id: string) {
    setExcursions(prev => prev.filter(item => item.id !== id))
    setStatsById(prev => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    setActiveRuns(prev => prev.filter(run => run.excursionId !== id))
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setError(null)
      try {
        await refresh()
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Не удалось загрузить кабинет')
          setReady(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
    // один bootstrap на жизнь layout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!ready) {
    return <PageLoading />
  }

  return (
    <CabinetDataContext.Provider
      value={{
        excursions,
        activeRuns,
        statsById,
        ready,
        error,
        setError,
        setActiveRuns,
        upsertExcursion,
        removeExcursionLocal,
        refresh,
      }}
    >
      {children}
    </CabinetDataContext.Provider>
  )
}

function emptyStats(): ExcursionStats {
  return {
    reports: [],
    reviews: [],
    totalVisitors: 0,
    averageRating: null,
  }
}

export function useCabinetData(): CabinetDataContextValue {
  const ctx = useContext(CabinetDataContext)
  if (!ctx) {
    throw new Error('useCabinetData must be used within CabinetDataProvider')
  }
  return ctx
}
