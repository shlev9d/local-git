import AddIcon from '@mui/icons-material/Add'
import LogoutIcon from '@mui/icons-material/Logout'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
  createExcursion,
  isRunLive,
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
import { RunQrPanel } from '@widgets/run-qr-panel'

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
  const [excursions, activeRuns] = await Promise.all([
    listExcursions(),
    listActiveRuns(),
  ])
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

  async function handleCreate() {
    setPendingId('create')
    setError(null)
    try {
      const created = await createExcursion()
      navigate(`/cabinet/excursions/${created.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось создать')
    } finally {
      setPendingId(null)
    }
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
      await startExcursion(excursion.id)
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить')
    } finally {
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

  const myActiveByExcursion = new Map<string, ExcursionRun>()
  for (const run of activeRuns) {
    if (!myActiveByExcursion.has(run.excursionId)) {
      myActiveByExcursion.set(run.excursionId, run)
    }
  }

  if (loading) {
    return (
      <Box sx={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack
        direction="row"
        spacing={2}
        sx={{
          mb: 4,
          alignItems: 'flex-start',
          justifyContent: 'space-between',
        }}
      >
        <Box>
          <Typography variant="overline" color="secondary.main">
            Кабинет
          </Typography>
          <Typography variant="h3" component="h1" sx={{ mt: 0.5 }}>
            Экскурсии
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Создавайте маршруты и запускайте публичные сессии с QR для
            посетителей.
          </Typography>
        </Box>
        <IconButton
          aria-label="Выйти"
          onClick={() => void handleLogout()}
          sx={{ mt: 0.5 }}
        >
          <LogoutIcon />
        </IconButton>
      </Stack>

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ mb: 3 }}
      >
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => void handleCreate()}
          disabled={pendingId === 'create'}
        >
          Создать экскурсию
        </Button>
      </Stack>

      <Stack divider={<Divider />} spacing={0}>
        {excursions.map((excursion) => {
          const run = myActiveByExcursion.get(excursion.id)
          const isRunning = Boolean(run && isRunLive(run))

          return (
            <Box key={excursion.id} sx={{ py: 2.5 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{
                  alignItems: { sm: 'center' },
                  justifyContent: 'space-between',
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" component="h2">
                    {excursion.title || 'Без названия'}
                    {isRunning ? (
                      <Typography
                        component="span"
                        variant="caption"
                        color="secondary.main"
                        sx={{ ml: 1.5, fontWeight: 600 }}
                      >
                        идёт
                      </Typography>
                    ) : null}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {excursion.durationMinutes} мин ·{' '}
                    {Object.keys(excursion.places).length} точек · обновлено{' '}
                    {formatDateTime(excursion.updatedAt)}
                  </Typography>
                </Box>
                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: 'wrap' }}
                >
                  <Button
                    component={RouterLink}
                    to={`/cabinet/excursions/${excursion.id}`}
                    variant="outlined"
                    size="small"
                  >
                    Редактировать
                  </Button>
                  {isRunning && run ? (
                    <Button
                      variant="contained"
                      color="inherit"
                      size="small"
                      disabled={pendingId === run.id}
                      onClick={() => void handleStop(run.id)}
                    >
                      Остановить
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      size="small"
                      disabled={pendingId === excursion.id}
                      onClick={() => void handleStart(excursion)}
                    >
                      Запустить
                    </Button>
                  )}
                  <Button variant="outlined" size="small" disabled>
                    Отзывы
                  </Button>
                  <Button
                    size="small"
                    color="inherit"
                    disabled={pendingId === excursion.id}
                    onClick={() => void handleDelete(excursion)}
                  >
                    Удалить
                  </Button>
                </Stack>
              </Stack>

              {isRunning && run ? (
                <RunQrPanel
                  url={visitorUrl(run.id)}
                  startedAt={run.startedAt}
                  endsAt={run.endsAt}
                />
              ) : null}
            </Box>
          )
        })}
      </Stack>

      {excursions.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          Пока нет экскурсий. Создайте первую.
        </Typography>
      ) : null}

      <Box sx={{ mt: 6 }}>
        <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
          Активные сессии на сервере
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Все текущие публичные запуски — любых гидов. Ссылка работает до
          остановки или окончания времени.
        </Typography>
        {activeRuns.length === 0 ? (
          <Typography color="text.secondary">Нет активных сессий.</Typography>
        ) : (
          <Stack divider={<Divider />} spacing={0}>
            {activeRuns.map((run) => (
              <Box key={run.id} sx={{ py: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {run.excursionTitle}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatDateTime(run.startedAt)} → {formatDateTime(run.endsAt)}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ mt: 0.5, wordBreak: 'break-all' }}
                >
                  {visitorUrl(run.id)}
                </Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Box>
    </Container>
  )
}
