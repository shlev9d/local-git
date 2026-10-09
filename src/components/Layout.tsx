import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { PlaceEntry } from '../types'
import { PlaceSection } from './PlaceSection'
import { SideMenu } from './SideMenu'

type Props = {
  places: PlaceEntry[]
}

export function Layout({ places }: Props) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 }, px: { xs: 2, md: 3 } }}>
      <Box sx={{ mb: { xs: 4, md: 6 }, maxWidth: 720 }}>
        <Typography
          variant="overline"
          color="secondary.main"
          sx={{ letterSpacing: '0.18em' }}
        >
          Авторская экскурсия
        </Typography>
        <Typography variant="h2" component="h1" sx={{ mt: 0.5, mb: 1.5 }}>
          Музы Зильбера
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
          Прогулка по историческому центру Гродно: от драмтеатра через замки и
          Советскую площадь до площади Ленина.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 280px' },
          gap: { xs: 2, md: 4 },
          alignItems: 'start',
        }}
      >
        <Stack
          component="main"
          divider={<Divider flexItem sx={{ borderColor: 'divider' }} />}
          spacing={0}
        >
          {places.map(({ id, place }, index) => (
            <PlaceSection key={id} id={id} place={place} index={index + 1} />
          ))}
        </Stack>

        <SideMenu places={places} />
      </Box>
    </Container>
  )
}
