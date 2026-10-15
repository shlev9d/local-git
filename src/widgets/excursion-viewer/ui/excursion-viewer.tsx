import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { PlaceEntry } from '@entities/place/model'
import { PlaceSection } from '@widgets/place-section'
import { SideMenu } from '@widgets/side-menu'

type Props = {
  title: string
  subtitle?: string
  places: PlaceEntry[]
  routeMapUrl?: string | null
}

export function ExcursionViewer({
  title,
  subtitle,
  places,
  routeMapUrl,
}: Props) {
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
          {title || 'Без названия'}
        </Typography>
        {subtitle ? (
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ lineHeight: 1.7 }}
          >
            {subtitle}
          </Typography>
        ) : null}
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

        <SideMenu places={places} routeMapUrl={routeMapUrl} />
      </Box>
    </Container>
  )
}
