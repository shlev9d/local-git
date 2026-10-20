import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import Rating from '@mui/material/Rating'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import {
  getExcursion,
  getExcursionStats,
  type Excursion,
  type ExcursionReview,
  type ExcursionRunReport,
  type ExcursionStats,
} from '@entities/excursion'
import { RunTimelineReport } from '@widgets/run-timeline-report'

function formatSessionTitle(startedAt: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(startedAt))
  } catch {
    return startedAt
  }
}

function formatReviewDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function sessionDurationLabel(report: ExcursionRunReport): string {
  const start =
    report.events.find((e) => e.kind === 'started')?.occurredAt ??
    report.run.startedAt
  const end =
    report.events.find((e) => e.kind === 'stopped')?.occurredAt ??
    report.run.endsAt
  const ms = new Date(end).getTime() - new Date(start).getTime()
  if (!Number.isFinite(ms) || ms < 0) return ''
  const totalMin = Math.round(ms / 60_000)
  if (totalMin < 60) return `${totalMin} мин`
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return m > 0 ? `${h} ч ${m} мин` : `${h} ч`
}

export function ExcursionStatsPage() {
  const { id } = useParams<{ id: string }>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [excursion, setExcursion] = useState<Excursion | null>(null)
  const [stats, setStats] = useState<ExcursionStats | null>(null)
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      setError('Экскурсия не указана.')
      return
    }

    let cancelled = false
    void (async () => {
      setLoading(true)
      setError(null)
      try {
        const [found, nextStats] = await Promise.all([
          getExcursion(id),
          getExcursionStats(id),
        ])
        if (cancelled) return
        if (!found) {
          setExcursion(null)
          setStats(null)
          setError('Экскурсия не найдена.')
        } else {
          setExcursion(found)
          setStats(nextStats)
          setSelectedRunId(nextStats.reports[0]?.run.id ?? null)
        }
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : 'Не удалось загрузить статистику',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <Box sx={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  if (error || !excursion || !stats) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error ?? 'Экскурсия не найдена.'}
        </Alert>
        <Button component={RouterLink} to="/cabinet" startIcon={<ArrowBackIcon />}>
          В кабинет
        </Button>
      </Container>
    )
  }

  const selected =
    stats.reports.find((item) => item.run.id === selectedRunId) ?? null

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Button
        component={RouterLink}
        to="/cabinet"
        startIcon={<ArrowBackIcon />}
        sx={{ mb: 2 }}
      >
        В кабинет
      </Button>

      <Typography
        variant="overline"
        color="secondary.main"
        sx={{ letterSpacing: '0.18em' }}
      >
        Статистика
      </Typography>
      <Typography variant="h3" component="h1" sx={{ mt: 0.5, mb: 1 }}>
        {excursion.title || 'Без названия'}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Посетители, отзывы и таймлайны завершённых запусков.
      </Typography>

      <SummaryStrip stats={stats} />

      <Typography variant="h5" component="h2" sx={{ mt: 4, mb: 2 }}>
        Отзывы
      </Typography>
      {stats.reviews.length === 0 ? (
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Пока нет отзывов. Посетители могут оценить экскурсию в меню или после
          остановки сессии.
        </Typography>
      ) : (
        <Stack spacing={2} sx={{ mb: 4 }}>
          {stats.reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </Stack>
      )}

      <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
        Запуски
      </Typography>

      {stats.reports.length === 0 ? (
        <Typography color="text.secondary">
          Пока нет завершённых сессий. Запустите экскурсию и завершите её —
          таймлайн появится здесь.
        </Typography>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '240px minmax(0, 1fr)' },
            gap: { xs: 3, md: 4 },
            alignItems: 'start',
          }}
        >
          <Stack
            divider={<Divider />}
            spacing={0}
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'background.paper',
              overflow: 'hidden',
            }}
          >
            {stats.reports.map((item) => {
              const selectedItem = item.run.id === selectedRunId
              const duration = sessionDurationLabel(item)
              return (
                <Box
                  key={item.run.id}
                  component="button"
                  type="button"
                  onClick={() => setSelectedRunId(item.run.id)}
                  sx={{
                    all: 'unset',
                    cursor: 'pointer',
                    display: 'block',
                    px: 2,
                    py: 1.75,
                    bgcolor: selectedItem ? 'action.selected' : 'transparent',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {formatSessionTitle(item.run.startedAt)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {duration || 'сессия'}
                    {item.visitorCount > 0
                      ? ` · ${item.visitorCount} устр.`
                      : ''}
                    {item.events.length > 0
                      ? ` · ${item.events.length} соб.`
                      : ''}
                  </Typography>
                </Box>
              )
            })}
          </Stack>

          <Box
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'background.paper',
              p: { xs: 2, md: 3 },
            }}
          >
            {selected ? (
              <>
                <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>
                  {formatSessionTitle(selected.run.startedAt)}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  {sessionDurationLabel(selected) || 'Длительность неизвестна'}
                  {selected.visitorCount > 0
                    ? ` · ${selected.visitorCount} устройств`
                    : ''}
                </Typography>
                <RunTimelineReport events={selected.events} />
              </>
            ) : (
              <Typography color="text.secondary">Выберите сессию слева.</Typography>
            )}
          </Box>
        </Box>
      )}
    </Container>
  )
}

function SummaryStrip({ stats }: { stats: ExcursionStats }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
        gap: 2,
      }}
    >
      <SummaryCell
        label="Уникальных устройств"
        value={String(stats.totalVisitors)}
      />
      <SummaryCell
        label="Средняя оценка"
        value={
          stats.averageRating == null
            ? '—'
            : stats.averageRating.toFixed(1)
        }
        extra={
          stats.averageRating != null ? (
            <Rating
              value={stats.averageRating}
              precision={0.5}
              readOnly
              size="small"
              sx={{ mt: 0.5 }}
            />
          ) : null
        }
      />
      <SummaryCell
        label="Отзывов"
        value={String(stats.reviews.length)}
      />
    </Box>
  )
}

function SummaryCell({
  label,
  value,
  extra,
}: {
  label: string
  value: string
  extra?: ReactNode
}) {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        px: 2,
        py: 1.75,
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" component="p" sx={{ mt: 0.25, fontWeight: 600 }}>
        {value}
      </Typography>
      {extra}
    </Box>
  )
}

function ReviewCard({ review }: { review: ExcursionReview }) {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        px: 2,
        py: 1.75,
      }}
    >
      <Stack direction="row" spacing={1} sx={{ mb: 0.5, alignItems: 'center' }}>
        <StarRoundedIcon color="secondary" fontSize="small" />
        <Rating value={review.rating} precision={0.5} readOnly size="small" />
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {review.rating.toFixed(1)}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
          {formatReviewDate(review.createdAt)}
        </Typography>
      </Stack>
      {review.comment ? (
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {review.comment}
        </Typography>
      ) : (
        <Typography variant="body2" color="text.secondary">
          Без комментария
        </Typography>
      )}
    </Box>
  )
}
