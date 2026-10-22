import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { assetUrl } from '@entities/place/lib'
import type { PlaceImage } from '@entities/place/model'
import { ImageViewer } from './image-viewer'

type Props = {
  images: PlaceImage[]
}

export function ImageGallery({ images }: Props) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  if (images.length === 0) return null

  return (
    <>
      <Stack spacing={2.5}>
        {images.map((image, index) => (
          <Box
            key={`${index}-${image.title}`}
            component="figure"
            sx={{ m: 0, minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}
          >
            <Box
              component="img"
              src={assetUrl(image.link)}
              alt={image.title}
              loading={index === 0 ? 'eager' : 'lazy'}
              {...(index === 0 ? { fetchPriority: 'high' as const } : {})}
              onClick={() => setActiveIndex(index)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setActiveIndex(index)
                }
              }}
              sx={{
                display: 'block',
                width: '100%',
                maxWidth: '100%',
                height: 'auto',
                maxHeight: { xs: 280, sm: 420 },
                objectFit: 'cover',
                borderRadius: 1.5,
                bgcolor: 'action.hover',
                cursor: 'zoom-in',
                transition: 'opacity 0.2s ease',
                '&:hover': { opacity: 0.92 },
              }}
            />
            <Typography
              component="figcaption"
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1, px: 0.5 }}
            >
              {image.title}
            </Typography>
          </Box>
        ))}
      </Stack>

      <ImageViewer
        images={images}
        index={activeIndex}
        onIndexChange={setActiveIndex}
        onClose={() => setActiveIndex(null)}
      />
    </>
  )
}
