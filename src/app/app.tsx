import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { useEffect } from 'react'
import { disablePageZoom } from '@shared/lib/disable-page-zoom'
import { theme } from '@shared/config/theme'
import { AppRoutes } from './routes'

export function App() {
  useEffect(() => disablePageZoom(), [])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppRoutes />
    </ThemeProvider>
  )
}
