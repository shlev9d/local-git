import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { useEffect } from 'react'
import { disablePageZoom } from '@shared/lib/disable-page-zoom'
import { enableStayInApp } from '@shared/lib/history-overlay'
import { theme } from '@shared/config/theme'
import { AppRoutes } from './routes'

export function App() {
  useEffect(() => {
    const stopZoom = disablePageZoom()
    const stopStay = enableStayInApp()
    return () => {
      stopZoom()
      stopStay()
    }
  }, [])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppRoutes />
    </ThemeProvider>
  )
}
