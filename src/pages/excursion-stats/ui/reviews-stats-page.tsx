import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, useLocation, useParams } from 'react-router-dom'
import { useCabinetData } from '@pages/cabinet-list/model'
import { PageShell } from '@shared/ui/page-shell'
import { ReviewCard } from './review-card'

export function ReviewsStatsPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const { excursions, statsById } = useCabinetData()
  const excursion = id ? (excursions.find(item => item.id === id) ?? null) : null
  const stats = id ? (statsById[id] ?? null) : null
  const statsSearch = (location.state as { statsSearch?: string } | null)?.statsSearch
  const backTo = id
    ? statsSearch
      ? `/cabinet/excursions/${id}/stats?${statsSearch}`
      : `/cabinet/excursions/${id}/stats`
    : '/cabinet'

  if (!id || !excursion || !stats) {
    return (
      <PageShell maxWidth='sm'>
        <Alert severity='warning' sx={{ mb: 2 }}>
          {!id ? 'Экскурсия не указана.' : 'Экскурсия не найдена.'}
        </Alert>
        <Button component={RouterLink} to={backTo} startIcon={<ArrowBackIcon />}>
          К статистике
        </Button>
      </PageShell>
    )
  }

  const reviews = stats.reviews

  return (
    <PageShell
      header={
        <Stack spacing={1} direction='row' sx={{ minWidth: 0, alignItems: 'center' }}>
          <Button component={RouterLink} to={backTo} sx={{ flexShrink: 0 }} variant='outlined'>
            <ArrowBackIcon />
          </Button>
          <Typography variant='overline' color='secondary.main' component='h1' noWrap sx={{ minWidth: 0 }}>
            Отзывы — {excursion.title || 'Без названия'}
          </Typography>
        </Stack>
      }
      contentGap={2}
    >
      {reviews.length === 0 ? (
        <Typography color='text.secondary'>Пока нет отзывов.</Typography>
      ) : (
        <Stack spacing={1}>
          {reviews.map(review => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </Stack>
      )}
    </PageShell>
  )
}
