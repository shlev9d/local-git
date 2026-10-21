import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Place } from '@entities/place/model'
import { ImageGallery } from './image-gallery'
import { UsefulLinks } from './useful-links'

type Props = {
  id: string
  place: Place
}

export function PlaceSection({ id, place }: Props) {
  return (
    <Box component="section" aria-labelledby={`place-title-${id}`} sx={{ py: { xs: 1, md: 2 } }}>
      <Stack spacing={3}>
        <ImageGallery images={place.images} />

        {place.description ? (
          <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
            {place.description}
          </Typography>
        ) : null}

        <UsefulLinks links={place.links} />
      </Stack>
    </Box>
  )
}
