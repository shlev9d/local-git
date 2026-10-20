import AddIcon from '@mui/icons-material/Add'
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PresentToAllOutlinedIcon from '@mui/icons-material/PresentToAllOutlined'
import StopIcon from '@mui/icons-material/Stop'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
  listActiveRuns,
  listExcursions,
  removeExcursion,
  startExcursion,
  stopExcursionRun,
  visitorUrl,
  type Excursion,
  type ExcursionRun,
} from '@entities/excursion'
import { signOut } from '@features/auth/model'
import { Chip } from '@mui/material'

function formatDateTime(iso: string): string {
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

async function loadCabinetData(): Promise<{
  excursions: Excursion[]
  activeRuns: ExcursionRun[]
}> {
  const [excursions, activeRuns] = await Promise.all([listExcursions(), listActiveRuns()])
  return { excursions, activeRuns }
}

export function CabinetListPage() {
  const navigate = useNavigate()
  const [excursions, setExcursions] = useState<Excursion[]>([])
  const [activeRuns, setActiveRuns] = useState<ExcursionRun[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)

  async function refresh() {
    const data = await loadCabinetData()
    setExcursions(data.excursions)
    setActiveRuns(data.activeRuns)
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await loadCabinetData()
        if (cancelled) return
        setExcursions(data.excursions)
        setActiveRuns(data.activeRuns)
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Не удалось загрузить данные')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  function handleCreate() {
    navigate('/cabinet/excursions/new')
  }

  async function handleLogout() {
    await signOut()
    navigate('/auth/login', { replace: true })
  }

  async function handleDelete(excursion: Excursion) {
    if (!window.confirm(`Удалить экскурсию «${excursion.title}»?`)) return
    setPendingId(excursion.id)
    setError(null)
    try {
      await removeExcursion(excursion.id)
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось удалить')
    } finally {
      setPendingId(null)
    }
  }

  async function handleStart(excursion: Excursion) {
    setPendingId(excursion.id)
    setError(null)
    try {
      const run = await startExcursion(excursion.id)
      navigate(`/cabinet/runs/${run.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить')
      setPendingId(null)
    }
  }

  async function handleStop(runId: string) {
    setPendingId(runId)
    setError(null)
    try {
      await stopExcursionRun(runId)
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось остановить')
    } finally {
      setPendingId(null)
    }
  }

  // После правила «одна active на гида» — 0 или 1 live
  const liveRun = activeRuns[0] ?? null
  const visibleExcursions = liveRun ? excursions.filter(excursion => excursion.id === liveRun.excursionId) : excursions

  if (loading) {
    return (
      <Box sx={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  return (
    <Container maxWidth='md' sx={{ py: { xs: 3, md: 5 } }}>
      <Stack
        direction='row'
        spacing={1}
        sx={{
          alignItems: 'flex-start',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant='overline' color='secondary.main'>
          Кабинет
        </Typography>
        <Stack direction='row' spacing={1}>
          <Button variant='contained' startIcon={<AddIcon />} onClick={handleCreate}>
            Создать экскурсию
          </Button>
          <IconButton aria-label='Выйти' onClick={() => void handleLogout()} sx={{ mt: 0.5 }}>
            <LogoutIcon />
          </IconButton>
        </Stack>
      </Stack>

      {error ? (
        <Alert severity='error' sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Stack spacing={1} sx={{ mt: 2 }}>
        {visibleExcursions.map(excursion => {
          const isRunning = Boolean(liveRun && liveRun.excursionId === excursion.id)

          return (
            <Box
              key={excursion.id}
              sx={{
                p: { xs: 1, md: 2 },
                borderRadius: 1,
                border: '1px solid',
                borderColor: isRunning ? 'primary.main' : 'divider',
              }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Stack
                    direction='row'
                    spacing={1}
                    useFlexGap
                    sx={{ alignItems: 'center', justifyContent: { xs: 'space-between', sm: 'flex-start' } }}
                  >
                    <Typography variant='h6' component='h2'>
                      {excursion.title || 'Без названия'}
                    </Typography>
                    {isRunning ? (
                      <Chip icon={<PlayArrowIcon />} label='активна' color='primary' size='small' sx={{ px: 1.5 }} />
                    ) : null}
                  </Stack>
                  <Typography variant='body2' color='text.secondary'>
                    {excursion.durationMinutes} мин · {excursion.placesCount} точек · обновлено{' '}
                    {formatDateTime(excursion.updatedAt)}
                  </Typography>
                </Box>
                <Stack direction='row' spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                  {isRunning && liveRun ? (
                    <>
                      <Button
                        variant='contained'
                        component={RouterLink}
                        to={`/cabinet/runs/${liveRun.id}`}
                        aria-label='Экран гида'
                      >
                        <PresentToAllOutlinedIcon />
                      </Button>
                      <Button
                        disabled={pendingId === liveRun.id}
                        aria-label='Остановить'
                        variant='outlined'
                        onClick={() => void handleStop(liveRun.id)}
                      >
                        <StopIcon />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant='contained'
                        component={RouterLink}
                        to={`/cabinet/excursions/${excursion.id}`}
                        aria-label='Редактировать'
                      >
                        <EditOutlinedIcon />
                      </Button>
                      <Button
                        variant='contained'
                        disabled={pendingId === excursion.id}
                        aria-label='Запустить'
                        onClick={() => void handleStart(excursion)}
                      >
                        <PlayArrowIcon />
                      </Button>
                      <Button
                        component={RouterLink}
                        to={`/cabinet/excursions/${excursion.id}/stats`}
                        aria-label='Статистика'
                        variant='outlined'
                      >
                        <BarChartOutlinedIcon />
                      </Button>
                      <Button
                        variant='outlined'
                        disabled={pendingId === excursion.id}
                        aria-label='Удалить'
                        onClick={() => void handleDelete(excursion)}
                      >
                        <DeleteOutlinedIcon />
                      </Button>
                    </>
                  )}
                </Stack>
              </Stack>
            </Box>
          )
        })}
      </Stack>

      {!liveRun && excursions.length === 0 ? (
        <Typography color='text.secondary' sx={{ mt: 2 }}>
          Пока нет экскурсий. Создайте первую.
        </Typography>
      ) : null}

      {liveRun && (
        <Box sx={{ mt: 6 }}>
          <Typography variant='h5'>Активная сессия</Typography>

          <Box sx={{ py: 2 }}>
            <Typography variant='subtitle1' sx={{ fontWeight: 600 }}>
              {liveRun.excursionTitle}
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {formatDateTime(liveRun.startedAt)} → {formatDateTime(liveRun.endsAt)}
            </Typography>
          </Box>
        </Box>
      )}
    </Container>
  )
}
