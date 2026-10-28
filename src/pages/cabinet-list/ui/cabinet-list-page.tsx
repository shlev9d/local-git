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
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { removeExcursion, startExcursion, stopExcursionRun, type Excursion } from '@entities/excursion'
import { signOut } from '@features/auth/model'
import { formatDateTime, formatDateTimeRange } from '@shared/lib/format-date'
import { paths } from '@shared/routing/paths'
import { usePageLoadingOverlay } from '@shared/ui/page-loading'
import { PageShell } from '@shared/ui/page-shell'
import { useCabinetData } from '../model'

export function CabinetListPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const pageLoading = usePageLoadingOverlay()
  const {
    excursions,
    activeRuns,
    error,
    setError,
    setActiveRuns,
    removeExcursionLocal,
    refresh,
  } = useCabinetData()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [savedFlash, setSavedFlash] = useState(() =>
    Boolean((location.state as { saved?: boolean } | null)?.saved),
  )

  useEffect(() => {
    if (!savedFlash) return
    navigate(location.pathname, { replace: true, state: null })
    const timer = window.setTimeout(() => setSavedFlash(false), 3000)
    return () => window.clearTimeout(timer)
  }, [savedFlash, location.pathname, navigate])

  function handleCreate() {
    navigate(paths.cabinet.excursions.new.url())
  }

  async function handleLogout() {
    await signOut()
    navigate(paths.auth.login.url(), { replace: true })
  }

  async function handleDelete(excursion: Excursion) {
    if (!window.confirm(`Удалить экскурсию «${excursion.title}»?`)) return
    setPendingId(excursion.id)
    setError(null)
    try {
      await removeExcursion(excursion.id)
      removeExcursionLocal(excursion.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось удалить')
    } finally {
      setPendingId(null)
    }
  }

  async function handleStart(excursion: Excursion) {
    pageLoading.show()
    setError(null)
    try {
      const run = await startExcursion(excursion.id)
      setActiveRuns([run])
      navigate(paths.cabinet.runs.live.url({ runId: run.id }), { state: { keepLoading: true } })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить')
      pageLoading.hide()
    }
  }

  async function handleStop(runId: string) {
    setPendingId(runId)
    setError(null)
    try {
      await stopExcursionRun(runId)
      setActiveRuns([])
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось остановить')
    } finally {
      setPendingId(null)
    }
  }

  const liveRun = activeRuns[0] ?? null
  const visibleExcursions = liveRun
    ? excursions.filter(excursion => excursion.id === liveRun.excursionId)
    : excursions

  return (
    <PageShell
      contentGap={2}
      header={
        <>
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
          {savedFlash ? (
            <Alert severity='success' sx={{ mt: 2 }} onClose={() => setSavedFlash(false)}>
              Сохранено
            </Alert>
          ) : null}
          {error ? (
            <Alert severity='error' sx={{ mt: 2 }}>
              {error}
            </Alert>
          ) : null}
        </>
      }
    >
      <Stack spacing={1}>
        {visibleExcursions.map(excursion => {
          const isRunning = Boolean(liveRun && liveRun.excursionId === excursion.id)
          const stopping = Boolean(liveRun && pendingId === liveRun.id)

          return (
            <Box
              key={excursion.id}
              onClick={
                isRunning && liveRun && !stopping
                  ? () => navigate(paths.cabinet.runs.live.url({ runId: liveRun.id }))
                  : undefined
              }
              sx={{
                p: { xs: 1, md: 2 },
                borderRadius: 1,
                border: '1px solid',
                borderColor: isRunning ? 'primary.main' : 'divider',
                cursor: isRunning && !stopping ? 'pointer' : undefined,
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
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Stack
                    direction='row'
                    spacing={1}
                    useFlexGap
                    sx={{
                      alignItems: 'center',
                      justifyContent: { xs: 'space-between', sm: 'flex-start' },
                      minWidth: 0,
                    }}
                  >
                    <Typography variant='h6' component='h2' noWrap sx={{ minWidth: 0 }}>
                      {excursion.title || 'Без названия'}
                    </Typography>
                    {isRunning ? (
                      <Chip
                        icon={<PlayArrowIcon />}
                        label='активна'
                        color='primary'
                        size='small'
                        sx={{ px: 1.5, flexShrink: 0 }}
                      />
                    ) : null}
                  </Stack>
                  <Typography variant='body2' color='text.secondary' noWrap>
                    {excursion.durationMinutes} мин · {excursion.placesCount} точек · обновлено{' '}
                    {formatDateTime(excursion.updatedAt)}
                  </Typography>
                </Box>
                <Stack
                  direction='row'
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: 'wrap', alignItems: 'center' }}
                  onClick={event => event.stopPropagation()}
                >
                  {isRunning && liveRun ? (
                    <>
                      <Button
                        variant='contained'
                        component={RouterLink}
                        to={paths.cabinet.runs.live.url({ runId: liveRun.id })}
                        disabled={stopping}
                        aria-label='Экран гида'
                      >
                        <PresentToAllOutlinedIcon />
                      </Button>
                      <Button
                        disabled={stopping}
                        aria-label='Остановить'
                        variant='outlined'
                        onClick={() => void handleStop(liveRun.id)}
                      >
                        {stopping ? <CircularProgress size={18} color='inherit' /> : <StopIcon />}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant='contained'
                        component={RouterLink}
                        to={paths.cabinet.excursions.edit.url({ id: excursion.id })}
                        aria-label='Редактировать'
                      >
                        <EditOutlinedIcon />
                      </Button>
                      <Button
                        variant='contained'
                        aria-label='Запустить'
                        onClick={() => void handleStart(excursion)}
                      >
                        <PlayArrowIcon />
                      </Button>
                      <Button
                        component={RouterLink}
                        to={paths.cabinet.excursions.stats.root.url({ id: excursion.id })}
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
            <Typography variant='subtitle1' noWrap sx={{ fontWeight: 600 }}>
              {liveRun.excursionTitle}
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {formatDateTimeRange(liveRun.startedAt, liveRun.endsAt)}
            </Typography>
          </Box>
        </Box>
      )}
    </PageShell>
  )
}
