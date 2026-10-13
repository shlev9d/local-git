import NearMeOutlinedIcon from '@mui/icons-material/NearMeOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { isExternalUrl, placeAnchorId } from '@entities/place/lib'
import type { Place } from '@entities/place/model'
import { ImageGallery } from './image-gallery'
import { UsefulLinks } from './useful-links'

type Props = {
  id: string
  place: Place
  index: number
}

export function PlaceSection({ id, place, index }: Props) {
  const mapHref = isExternalUrl(place.link)
    ? place.link
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.link)}`

  return (
    <Box
      id={placeAnchorId(id)}
      component="section"
      sx={{
        scrollMarginTop: { xs: 72, md: 24 },
        py: { xs: 3, md: 4 },
      }}
    >
      <Stack
        direction="row"
        spacing={2}
        sx={{
          mb: 2.5,
          alignItems: 'flex-start',
          justifyContent: 'space-between',
        }}
      >
        <Box>
          <Typography
            variant="overline"
            color="secondary.main"
            sx={{ letterSpacing: '0.12em' }}
          >
            Точка {index}
          </Typography>
          <Typography variant="h4" component="h2">
            {place.title}
          </Typography>
        </Box>

        <Tooltip title="Точка на карте">
          <IconButton
            component="a"
            href={mapHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Открыть на карте: ${place.title}`}
            color="primary"
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
            }}
          >
            <NearMeOutlinedIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack spacing={3}>
        <ImageGallery images={place.images} />

        {place.description ? (
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ lineHeight: 1.7 }}
          >
            {place.description}
          </Typography>
        ) : null}

        <UsefulLinks links={place.links} />
      </Stack>
    </Box>
  )
}
