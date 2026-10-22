import StarRoundedIcon from '@mui/icons-material/StarRounded'
import Box from '@mui/material/Box'
import Rating from '@mui/material/Rating'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ExcursionReview } from '@entities/excursion'
import { formatDateTime } from '@shared/lib/format-date'

export function ReviewCard({ review }: { review: ExcursionReview }) {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
        px: { xs: 1, sm: 2 },
        py: { xs: 0.5, sm: 1.5 },
      }}
    >
      <Stack direction='row' spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant='caption' color='text.secondary'>
          {formatDateTime(review.createdAt)}
        </Typography>
        <Stack direction='row' spacing={0.5} sx={{ alignItems: 'center' }}>
          <Rating value={review.rating} precision={0.5} readOnly />
          <Typography variant='body2' sx={{ fontWeight: 600 }}>
            {review.rating.toFixed(1)}
          </Typography>
        </Stack>
      </Stack>
      {review.comment ? (
        <Typography variant='body2' sx={{ whiteSpace: 'pre-wrap' }}>
          {review.comment}
        </Typography>
      ) : (
        <Typography variant='body2' color='text.secondary'>
          Без комментария
        </Typography>
      )}
    </Box>
  )
}
