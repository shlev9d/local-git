import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined'
import PersonIcon from '@mui/icons-material/Person'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink, useLocation, useParams } from 'react-router-dom'
import type { ExcursionReview, ExcursionRunReport } from '@entities/excursion'
import { useCabinetData } from '@pages/cabinet-list/model'
import { formatDateTimeRange } from '@shared/lib/format-date'
import { PageShell } from '@shared/ui/page-shell'
import { RunTimelineReport } from '@widgets/run-timeline-report'
import { ReviewCard } from './review-card'

function sessionBounds(report: ExcursionRunReport): { start: string; end: string } {
  const start = report.events.find(e => e.kind === 'started')?.occurredAt ?? report.run.startedAt
  const end = report.events.find(e => e.kind === 'stopped')?.occurredAt ?? report.run.endsAt
  return { start, end }
}

function averageRating(reviews: ExcursionReview[]): number | null {
  if (reviews.length === 0) return null
  return Math.round((reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length) * 10) / 10
}

export function RunStatsPage() {
  const { id, runId } = useParams<{ id: string; runId: string }>()
  const location = useLocation()
  const { excursions, statsById } = useCabinetData()
  const excursion = id ? (excursions.find(item => item.id === id) ?? null) : null
  const stats = id ? (statsById[id] ?? null) : null
  const report = stats && runId ? (stats.reports.find(item => item.run.id === runId) ?? null) : null
  const reviews = stats && runId ? stats.reviews.filter(item => item.runId === runId) : []
  const statsSearch = (location.state as { statsSearch?: string } | null)?.statsSearch
  const backTo = id
    ? statsSearch
      ? `/cabinet/excursions/${id}/stats?${statsSearch}`
      : `/cabinet/excursions/${id}/stats`
    : '/cabinet'

  if (!id || !runId || !excursion || !stats || !report) {
    return (
      <PageShell maxWidth='sm'>
        <Alert severity='warning' sx={{ mb: 2 }}>
          {!id || !runId ? 'Запуск не указан.' : 'Запуск не найден.'}
        </Alert>
        <Button component={RouterLink} to={backTo} startIcon={<ArrowBackIcon />}>
          К статистике
        </Button>
      </PageShell>
    )
  }

  const { start, end } = sessionBounds(report)
  const avg = averageRating(reviews)

  return (
    <PageShell
      header={
        <Stack spacing={1} direction='row' sx={{ minWidth: 0, alignItems: 'center' }}>
          <Button component={RouterLink} to={backTo} sx={{ flexShrink: 0 }} variant='outlined'>
            <ArrowBackIcon />
          </Button>
          <Typography variant='overline' color='secondary.main' component='h1' noWrap sx={{ minWidth: 0 }}>
            {formatDateTimeRange(start, end)}
          </Typography>
        </Stack>
      }
      contentGap={2}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: { xs: 0.5, sm: 2 },
        }}
      >
        <SummaryCell icon={<PersonIcon sx={{ fontSize: 16 }} />} value={String(report.visitorCount)} />
        <SummaryCell
          icon={<StarRoundedIcon sx={{ fontSize: 16 }} />}
          value={avg == null ? '—' : `${avg.toFixed(1)}/5`}
        />
        <SummaryCell icon={<ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 16 }} />} value={String(reviews.length)} />
      </Box>

      <Divider sx={{ my: 1 }} />

      <Typography variant='caption' color='secondary.main' component='h2'>
        Отзывы
      </Typography>
      {reviews.length === 0 ? (
        <Typography color='text.secondary' sx={{ mb: 1 }}>
          Пока нет отзывов по этому запуску.
        </Typography>
      ) : (
        <Stack spacing={1} sx={{ mb: 1 }}>
          {reviews.map(review => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </Stack>
      )}

      <Typography variant='caption' color='secondary.main' component='h2'>
        События
      </Typography>
      <Box
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          bgcolor: 'background.paper',
          px: 1.5,
        }}
      >
        <RunTimelineReport events={report.events} />
      </Box>
    </PageShell>
  )
}

function SummaryCell({ icon, value }: { icon: ReactNode; value: string }) {
  return (
    <Typography
      variant='caption'
      color='text.secondary'
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
        px: 1,
        gap: 0.5,
        height: 32,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 0,
      }}
    >
      {icon}
      {value}
    </Typography>
  )
}
