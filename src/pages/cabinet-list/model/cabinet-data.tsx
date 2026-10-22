import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import {
  listActiveRuns,
  listExcursions,
  type Excursion,
  type ExcursionRun,
} from '@entities/excursion'

export type GuidePayload = {
  run: ExcursionRun
  excursion: Excursion
}

type CabinetDataContextValue = {
  excursions: Excursion[]
  activeRuns: ExcursionRun[]
  /** Полный payload экрана гида — чтобы не грузить снова при возврате */
  guidePayload: GuidePayload | null
  /** false до первой успешной загрузки списка */
  ready: boolean
  error: string | null
  setError: Dispatch<SetStateAction<string | null>>
  setActiveRuns: Dispatch<SetStateAction<ExcursionRun[]>>
  setGuidePayload: Dispatch<SetStateAction<GuidePayload | null>>
  refresh: () => Promise<void>
}

const CabinetDataContext = createContext<CabinetDataContextValue | null>(null)

async function loadCabinetData() {
  const [excursions, activeRuns] = await Promise.all([listExcursions(), listActiveRuns()])
  return { excursions, activeRuns }
}

export function CabinetDataProvider({ children }: { children: ReactNode }) {
  const [excursions, setExcursions] = useState<Excursion[]>([])
  const [activeRuns, setActiveRuns] = useState<ExcursionRun[]>([])
  const [guidePayload, setGuidePayload] = useState<GuidePayload | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function refresh() {
    const data = await loadCabinetData()
    setExcursions(data.excursions)
    setActiveRuns(data.activeRuns)
    setReady(true)
    setGuidePayload(prev => {
      if (!prev) return null
      return data.activeRuns.some(run => run.id === prev.run.id) ? prev : null
    })
  }

  return (
    <CabinetDataContext.Provider
      value={{
        excursions,
        activeRuns,
        guidePayload,
        ready,
        error,
        setError,
        setActiveRuns,
        setGuidePayload,
        refresh,
      }}
    >
      {children}
    </CabinetDataContext.Provider>
  )
}

export function useCabinetData(): CabinetDataContextValue {
  const ctx = useContext(CabinetDataContext)
  if (!ctx) {
    throw new Error('useCabinetData must be used within CabinetDataProvider')
  }
  return ctx
}
