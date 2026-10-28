import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined'
import PersonIcon from '@mui/icons-material/Person'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Pagination from '@mui/material/Pagination'
import Stack from '@mui/material/Stack'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link as RouterLink, useParams, useSearchParams } from 'react-router-dom'
import type { ExcursionRunReport, ExcursionStats } from '@entities/excursion'
import { useCabinetData } from '@pages/cabinet-list/model'
import { formatDateTimeRange, formatDuration } from '@shared/lib/format-date'
import { paths } from '@shared/routing/paths'
import { PageShell } from '@shared/ui/page-shell'
import { statsLocationState, statsQueryFromSearchParams } from '../lib'

type StatsPeriod = 'week' | 'month' | 'all'

/** Высота строки списка + gap Stack spacing={0.5}. */
const ROW_HEIGHT = 38
const ROW_GAP = 4

const PERIOD_OPTIONS: { value: StatsPeriod; label: string }[] = [
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
  { value: 'all', label: 'Все' },
]

function parsePeriod(value: string | null): StatsPeriod {
  if (value === 'week' || value === 'month' || value === 'all') return value
  return 'all'
}

function parsePage(value: string | null): number {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : 1
}

function periodCutoffMs(period: StatsPeriod): number | null {
  if (period === 'all') return null
  const days = period === 'week' ? 7 : 30
  return Date.now() - days * 24 * 60 * 60 * 1000
}

function isInPeriod(iso: string, cutoffMs: number | null): boolean {
  if (cutoffMs == null) return true
  return new Date(iso).getTime() >= cutoffMs
}

function sessionBounds(report: ExcursionRunReport): { start: string; end: string } {
  const start = report.events.find(e => e.kind === 'started')?.occurredAt ?? report.run.startedAt
  const end = report.events.find(e => e.kind === 'stopped')?.occurredAt ?? report.run.endsAt
  return { start, end }
}

function sessionDurationLabel(report: ExcursionRunReport): string {
  const { start, end } = sessionBounds(report)
  const ms = new Date(end).getTime() - new Date(start).getTime()
  if (!Number.isFinite(ms) || ms < 0) return ''
  return formatDuration(ms)
}

function pageSizeFromHeight(height: number): number {
  if (height <= 0) return 1
  return Math.max(1, Math.floor((height + ROW_GAP) / (ROW_HEIGHT + ROW_GAP)))
}

function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize
  return items.slice(start, start + pageSize)
}

function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

export function ExcursionStatsPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const { excursions, statsById } = useCabinetData()
  const excursion = id ? (excursions.find(item => item.id === id) ?? null) : null
  const stats = id ? (statsById[id] ?? null) : null
  const period = parsePeriod(searchParams.get('period'))
  const page = parsePage(searchParams.get('page'))
  const listViewportRef = useRef<HTMLDivElement>(null)
  const [pageSize, setPageSize] = useState(1)

  useLayoutEffect(() => {
    const el = listViewportRef.current
    if (!el) return

    function update() {
      if (!el) return
      setPageSize(pageSizeFromHeight(el.clientHeight))
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [id, Boolean(stats)])

  if (!id || !excursion || !stats) {
    return (
      <PageShell maxWidth='sm'>
        <Alert severity='warning' sx={{ mb: 2 }}>
          {!id ? 'Экскурсия не указана.' : 'Экскурсия не найдена.'}
        </Alert>
        <Button component={RouterLink} to={paths.cabinet.root.url()} startIcon={<ArrowBackIcon />}>
          В кабинет
        </Button>
      </PageShell>
    )
  }

  const cutoffMs = periodCutoffMs(period)
  const reports = stats.reports.filter(item => isInPeriod(item.run.startedAt, cutoffMs))
  const totalPages = pageCount(reports.length, pageSize)
  const safePage = Math.min(page, totalPages)
  const reportsSlice = paginate(reports, safePage, pageSize)
  const listQuery = statsQueryFromSearchParams(searchParams)
  const linkState = statsLocationState(listQuery)
  const showPagination = reports.length > pageSize

  const handlePeriod = (_: unknown, next: StatsPeriod | null) => {
    if (next == null) return
    const nextParams = new URLSearchParams(searchParams)
    if (next === 'all') nextParams.delete('period')
    else nextParams.set('period', next)
    nextParams.delete('page')
    setSearchParams(nextParams, { replace: true })
  }

  const handlePage = (_: unknown, next: number) => {
    const nextParams = new URLSearchParams(searchParams)
    if (next <= 1) nextParams.delete('page')
    else nextParams.set('page', String(next))
    setSearchParams(nextParams, { replace: true })
  }

  return (
    <PageShell
      header={
        <Stack spacing={1} direction='row' sx={{ minWidth: 0, alignItems: 'center' }}>
          <Button component={RouterLink} to={paths.cabinet.root.url()} sx={{ flexShrink: 0 }} variant='outlined'>
            <ArrowBackIcon />
          </Button>
          <Typography variant='overline' color='secondary.main' component='h1' noWrap sx={{ minWidth: 0 }}>
            Статистика — {excursion.title || 'Без названия'}
          </Typography>
        </Stack>
      }
      contentGap={2}
      contentSx={{ display: 'flex', flexDirection: 'column' }}
    >
      <Box sx={{ flexShrink: 0 }}>
        <SummaryStrip stats={stats} excursionId={id} linkState={linkState} />
        <Divider sx={{ my: 1 }} />
        <ToggleButtonGroup
          exclusive
          value={period}
          onChange={handlePeriod}
          aria-label='Период статистики'
          sx={{ display: 'flex', width: 'fit-content', mx: 'auto', mb: 1 }}
        >
          {PERIOD_OPTIONS.map(option => (
            <ToggleButton key={option.value} value={option.value}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>

      {reports.length === 0 ? (
        <Typography color='text.secondary'>
          {stats.reports.length === 0 ? 'Пока нет завершённых запусков.' : 'Нет запусков за выбранный период.'}
        </Typography>
      ) : (
        <Stack spacing={1} sx={{ flex: 1, minHeight: 0 }}>
          <Box ref={listViewportRef} sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <Stack spacing={0.5}>
              {reportsSlice.map(item => {
                const { start, end } = sessionBounds(item)
                const duration = sessionDurationLabel(item)
                const placeCount = item.events.filter(e => e.kind === 'place').length
                return (
                  <Box
                    key={item.run.id}
                    component={RouterLink}
                    to={paths.cabinet.excursions.stats.run.url({ id, runId: item.run.id })}
                    state={linkState}
                    sx={{
                      textDecoration: 'none',
                      color: 'inherit',
                      cursor: 'pointer',
                      boxSizing: 'border-box',
                      height: ROW_HEIGHT,
                      px: 1.5,
                      border: 1,
                      borderRadius: 1,
                      gap: 1,
                      borderColor: 'divider',
                      bgcolor: 'background.paper',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      overflow: 'hidden',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <Typography variant='subtitle2' noWrap sx={{ minWidth: 0, fontWeight: 600, flex: 1 }}>
                      {formatDateTimeRange(start, end)}
                    </Typography>
                    <Stack
                      direction='row'
                      spacing={1}
                      useFlexGap
                      sx={{ alignItems: 'center', color: 'text.secondary', flexShrink: 0 }}
                    >
                      <Typography variant='caption' color='inherit'>
                        {duration || 'сессия'}
                      </Typography>
                      {item.visitorCount > 0 ? (
                        <Stack direction='row' spacing={0.25} sx={{ alignItems: 'center' }}>
                          <PersonIcon sx={{ fontSize: 14 }} />
                          <Typography variant='caption' color='inherit'>
                            {item.visitorCount}
                          </Typography>
                        </Stack>
                      ) : null}
                      {placeCount > 0 ? (
                        <Stack direction='row' spacing={0.25} sx={{ alignItems: 'center' }}>
                          <PlaceOutlinedIcon sx={{ fontSize: 14 }} />
                          <Typography variant='caption' color='inherit'>
                            {placeCount}
                          </Typography>
                        </Stack>
                      ) : null}
                    </Stack>
                  </Box>
                )
              })}
            </Stack>
          </Box>
          <Box
            sx={{
              flexShrink: 0,
              minHeight: 32,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {showPagination ? <Pagination count={totalPages} page={safePage} onChange={handlePage} /> : null}
          </Box>
        </Stack>
      )}
    </PageShell>
  )
}

function SummaryStrip({
  stats,
  excursionId,
  linkState,
}: {
  stats: ExcursionStats
  excursionId: string
  linkState: ReturnType<typeof statsLocationState>
}) {
  const chipSx = {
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
  } as const

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: { xs: 0.5, sm: 2 },
      }}
    >
      <Typography variant='caption' color='text.secondary' sx={chipSx}>
        <PersonIcon sx={{ fontSize: 16 }} />
        Посетителей - {stats.totalVisitors}
      </Typography>
      <Typography variant='caption' color='text.secondary' sx={chipSx}>
        <StarRoundedIcon sx={{ fontSize: 16 }} />
        {stats.averageRating == null ? '—' : `${stats.averageRating.toFixed(1)}/5`}
      </Typography>
      <Button
        variant='contained'
        component={RouterLink}
        to={paths.cabinet.excursions.stats.reviews.url({ id: excursionId })}
        state={linkState}
        startIcon={<ChatBubbleOutlineOutlinedIcon />}
      >
        Отзывы - {stats.reviews.length}
      </Button>
      <Button
        variant='contained'
        component={RouterLink}
        to={paths.cabinet.excursions.stats.chronology.url({ id: excursionId })}
        state={linkState}
        startIcon={<PlaceOutlinedIcon />}
      >
        Хронология
      </Button>
    </Box>
  )
}
