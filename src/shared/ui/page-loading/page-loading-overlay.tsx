import Box from '@mui/material/Box'
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { PageLoading } from './page-loading'

type PageLoadingOverlayApi = {
  show: () => void
  hide: () => void
}

const PageLoadingOverlayContext = createContext<PageLoadingOverlayApi | null>(null)

/** Оверлей поверх роутов: спиннер не размонтируется при navigate. */
export function PageLoadingOverlayProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false)

  const api = useMemo<PageLoadingOverlayApi>(
    () => ({
      show: () => setVisible(true),
      hide: () => setVisible(false),
    }),
    [],
  )

  return (
    <PageLoadingOverlayContext.Provider value={api}>
      {children}
      {visible ? (
        <Box
          sx={{
            position: 'fixed',
            inset: 0,
            zIndex: theme => theme.zIndex.modal + 1,
            bgcolor: 'background.default',
          }}
        >
          <PageLoading />
        </Box>
      ) : null}
    </PageLoadingOverlayContext.Provider>
  )
}

export function usePageLoadingOverlay(): PageLoadingOverlayApi {
  const ctx = useContext(PageLoadingOverlayContext)
  if (!ctx) {
    throw new Error('usePageLoadingOverlay must be used within PageLoadingOverlayProvider')
  }
  return ctx
}
