import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, useLocation, useParams } from 'react-router-dom'
import { getSortedPlaces } from '@entities/place/lib'
import { useCabinetData } from '@pages/cabinet-list/model'
import { formatDuration } from '@shared/lib/format-date'
import { PageShell } from '@shared/ui/page-shell'
import { buildPlaceDwellStats } from '../lib'
import type { PlaceDwellStat } from '../lib'

export function ChronologyStatsPage() {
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

  const places = getSortedPlaces(excursion.places)
  const placeStats = buildPlaceDwellStats(places, stats.reports)

  return (
    <PageShell
      header={
        <Stack spacing={1} direction='row' sx={{ minWidth: 0, alignItems: 'center' }}>
          <Button component={RouterLink} to={backTo} sx={{ flexShrink: 0 }} variant='outlined'>
            <ArrowBackIcon />
          </Button>
          <Typography variant='overline' color='secondary.main' component='h1' noWrap sx={{ minWidth: 0 }}>
            Хронология — {excursion.title || 'Без названия'}
          </Typography>
        </Stack>
      }
      contentGap={2}
    >
      {placeStats.length === 0 ? (
        <Typography color='text.secondary'>В экскурсии пока нет точек.</Typography>
      ) : (
        <Stack spacing={0.5}>
          {placeStats.map((item, index) => (
            <PlaceStatRow key={item.placeId} index={index + 1} stat={item} />
          ))}
        </Stack>
      )}
    </PageShell>
  )
}

function PlaceStatRow({ index, stat }: { index: number; stat: PlaceDwellStat }) {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: { xs: 'stretch', sm: 'center' },
        flexDirection: { xs: 'column', sm: 'row' },
        gap: 0.5,
        bgcolor: 'background.paper',
        px: 1.5,
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      <Typography variant='subtitle2' noWrap sx={{ minWidth: 0, fontWeight: 600, flex: 1 }}>
        {index}. {stat.title}
      </Typography>
      {stat.samples === 0 ? (
        <Typography variant='body2' color='text.secondary' sx={{ flexShrink: 0 }}>
          Нет данных по запускам
        </Typography>
      ) : (
        <Stack
          direction='row'
          spacing={1}
          useFlexGap
          sx={{ flexWrap: 'wrap', color: 'text.secondary', flexShrink: 0 }}
        >
          <Typography variant='caption' color='inherit'>
            {stat.samples} записей ·
          </Typography>
          <Typography variant='caption' color='inherit' sx={{ minWidth: 54, textAlign: 'center' }}>
            ⌀ {formatDuration(stat.avgMs ?? 0)}
          </Typography>
          <Typography variant='caption' color='inherit' sx={{ minWidth: 54, textAlign: 'center' }}>
            | ↓ {formatDuration(stat.minMs ?? 0)}
          </Typography>
          <Typography variant='caption' color='inherit' sx={{ minWidth: 54, textAlign: 'center' }}>
            | ↑ {formatDuration(stat.maxMs ?? 0)}
          </Typography>
        </Stack>
      )}
    </Box>
  )
}
