import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import placesData from './data/data.json'
import { Layout } from './components/Layout'
import { theme } from './theme'
import type { PlacesData } from './types'
import { getSortedPlaces } from './utils/places'

const data = placesData as PlacesData
const places = getSortedPlaces(data)

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Layout places={places} />
    </ThemeProvider>
  )
}
