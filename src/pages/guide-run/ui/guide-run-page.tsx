import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import {
  getGuideRunPayload,
  isRunLive,
  recordGuidePlaceArrival,
  stopExcursionRun,
  subscribeRun,
  visitorUrl,
  type Excursion,
  type ExcursionRun,
  type RunTimelineEvent,
} from '@entities/excursion'
import { getSortedPlaces } from '@entities/place/lib'
import { QrFullscreenDialog } from '@widgets/run-qr-panel'
import { RunTimelineReport } from '@widgets/run-timeline-report'
import { SideMenu } from '@widgets/side-menu'

function formatClock(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function formatElapsed(startedAt: string, nowMs: number): string {
  const started = new Date(startedAt).getTime()
  const totalSec = Math.max(0, Math.floor((nowMs - started) / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}

export function GuideRunPage() {
  const { runId } = useParams<{ runId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [excursion, setExcursion] = useState<Excursion | null>(null)
  const [run, setRun] = useState<ExcursionRun | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stopping, setStopping] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [activeId, setActiveId] = useState('')
  const [report, setReport] = useState<RunTimelineEvent[] | null>(null)
  const [logging, setLogging] = useState(false)
  const lastLoggedPlaceIdRef = useRef<string | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!runId) {
      setLoading(false)
      setError('Сессия не указана.')
      return
    }

    let cancelled = false
    let unsubscribe = () => {}

    void (async () => {
      setLoading(true)
      setError(null)
      setReport(null)
      try {
        const payload = await getGuideRunPayload(runId)
        if (cancelled) return
        if (!payload) {
          setExcursion(null)
          setRun(null)
          setError(
            'Сессия не найдена, уже завершена или принадлежит другому гиду.',
          )
          setLoading(false)
          return
        }
        setExcursion(payload.excursion)
        setRun(payload.run)
        const sorted = getSortedPlaces(payload.excursion.places)
        const startId =
          (payload.run.currentPlaceId &&
          sorted.some((p) => p.id === payload.run.currentPlaceId)
            ? payload.run.currentPlaceId
            : null) ??
          sorted[0]?.id ??
          ''
        setActiveId(startId)
        lastLoggedPlaceIdRef.current = startId
        setLoading(false)

        unsubscribe = subscribeRun(runId, (next) => {
          if (cancelled) return
          if (!next || !isRunLive(next)) {
            setRun(next)
            if (!report) {
              setError('Экскурсия остановлена или время сессии истекло.')
            }
          } else {
            setRun(next)
            setError(null)
          }
        })
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'Не удалось открыть сессию')
        setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      unsubscribe()
    }
    // report в subscribe намеренно не в deps — только флаг при стопе
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId])

  const places = excursion ? getSortedPlaces(excursion.places) : []

  useEffect(() => {
    if (places.length === 0) return
    if (!places.some((entry) => entry.id === activeId)) {
      setActiveId(places[0].id)
    }
  }, [places, activeId])

  useEffect(() => {
    if (!activeId || report) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeId, report])

  /** Меню — только просмотр подсказок, маяк группы не двигаем. */
  function browsePlace(placeId: string) {
    setActiveId(placeId)
  }

  /** «Дальше» — сдвигает актуальную точку группы (+ открывает её гиду). */
  async function advanceGroupPlace() {
    if (!run || logging) return
    const focusId = run.currentPlaceId ?? lastLoggedPlaceIdRef.current
    const index = places.findIndex((entry) => entry.id === focusId)
    if (index < 0) return
    if (index >= places.length - 1) {
      await handleStop()
      return
    }

    const next = places[index + 1]
    setActiveId(next.id)
    setLogging(true)
    try {
      await recordGuidePlaceArrival(run.id, {
        id: next.id,
        title: next.place.title || 'Точка',
        index: index + 2,
      })
      lastLoggedPlaceIdRef.current = next.id
      setRun((prev) =>
        prev ? { ...prev, currentPlaceId: next.id } : prev,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось зафиксировать переход')
    } finally {
      setLogging(false)
    }
  }

  async function handleStop() {
    if (!run || stopping) return
    setStopping(true)
    try {
      const timeline = await stopExcursionRun(run.id)
      setReport(timeline)
      setRun({ ...run, status: 'stopped', endsAt: new Date().toISOString() })
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось остановить')
    } finally {
      setStopping(false)
    }
  }

  if (loading) {
    return (
      <Box sx={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  if (report) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Typography
          variant="overline"
          color="secondary.main"
          sx={{ letterSpacing: '0.18em' }}
        >
          Отчёт по времени
        </Typography>
        <Typography variant="h4" component="h1" sx={{ mt: 0.5, mb: 1 }}>
          {excursion?.title || 'Экскурсия'}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Сессия завершена. Таймлайн переходов:
        </Typography>
        <Box sx={{ mb: 4 }}>
          <RunTimelineReport events={report} />
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button
            component={RouterLink}
            to="/cabinet"
            variant="contained"
            startIcon={<ArrowBackIcon />}
          >
            В кабинет
          </Button>
          {excursion ? (
            <Button
              component={RouterLink}
              to={`/cabinet/excursions/${excursion.id}/reports`}
              variant="outlined"
            >
              Все отчёты
            </Button>
          ) : null}
        </Stack>
      </Container>
    )
  }

  if (error || !excursion || !run || !isRunLive(run)) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="info" sx={{ mb: 2 }}>
          {error ?? 'Сессия недоступна.'}
        </Alert>
        <Button
          component={RouterLink}
          to="/cabinet"
          startIcon={<ArrowBackIcon />}
        >
          В кабинет
        </Button>
      </Container>
    )
  }

  const activeIndex = places.findIndex((entry) => entry.id === activeId)
  const active =
    activeIndex >= 0 ? places[activeIndex] : (places[0] ?? null)
  const visitorLink = visitorUrl(run.id)
  const focusId = run.currentPlaceId ?? lastLoggedPlaceIdRef.current
  const focusIndex = places.findIndex((entry) => entry.id === focusId)
  const isLastFocus =
    focusIndex >= 0 && focusIndex === places.length - 1
  const viewingAwayFromFocus =
    Boolean(focusId) && focusId !== activeId

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 }, px: { xs: 2, md: 3 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{
          mb: 3,
          alignItems: { sm: 'center' },
          justifyContent: 'space-between',
        }}
      >
        <Button
          component={RouterLink}
          to="/cabinet"
          startIcon={<ArrowBackIcon />}
          sx={{ alignSelf: 'flex-start' }}
        >
          В кабинет
        </Button>
        <Button
          variant="contained"
          color="inherit"
          disabled={stopping || logging}
          onClick={() => void handleStop()}
        >
          {stopping ? 'Остановка…' : 'Остановить'}
        </Button>
      </Stack>

      <Box sx={{ mb: { xs: 3, md: 4 }, maxWidth: 720 }}>
        <Typography
          variant="overline"
          color="secondary.main"
          sx={{ letterSpacing: '0.18em' }}
        >
          Режим гида
        </Typography>
        <Typography variant="h2" component="h1" sx={{ mt: 0.5, mb: 1.5 }}>
          {excursion.title || 'Без названия'}
        </Typography>
        <Typography
          variant="body1"
          color="text.secondary"
          sx={{ lineHeight: 1.7 }}
        >
          Старт {formatClock(run.startedAt)} · идёт{' '}
          {formatElapsed(run.startedAt, nowMs)} · до {formatClock(run.endsAt)}
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 280px' },
          gap: { xs: 2, md: 4 },
          alignItems: 'start',
        }}
      >
        <Box component="main" sx={{ py: { xs: 1, md: 2 } }}>
          {active ? (
            <Stack spacing={3}>
              <Box>
                <Typography
                  variant="overline"
                  color="secondary.main"
                  sx={{ letterSpacing: '0.12em' }}
                >
                  Точка {activeIndex >= 0 ? activeIndex + 1 : 1}
                </Typography>
                <Typography variant="h4" component="h2" sx={{ mb: 2 }}>
                  {active.place.title || 'Точка'}
                </Typography>
                {active.place.hints.trim() ? (
                  <Typography
                    variant="body1"
                    sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}
                  >
                    {active.place.hints}
                  </Typography>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Нет подсказок для этой точки. Добавьте их в редакторе.
                  </Typography>
                )}
              </Box>

              {viewingAwayFromFocus ? (
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => focusId && browsePlace(focusId)}
                  sx={{ alignSelf: 'flex-start' }}
                >
                  К актуальной точке
                </Button>
              ) : null}
              <Button
                variant="contained"
                size="large"
                disabled={stopping || logging || places.length === 0}
                onClick={() => void advanceGroupPlace()}
                sx={{ alignSelf: 'flex-start', minWidth: 160 }}
              >
                {isLastFocus ? 'Завершить' : 'Дальше'}
              </Button>
            </Stack>
          ) : (
            <Typography color="text.secondary">Нет точек маршрута.</Typography>
          )}
        </Box>

        <SideMenu
          places={places}
          activeId={active?.id ?? ''}
          focusId={focusId}
          onSelect={browsePlace}
          routeMapUrl={excursion.routeMapUrl || null}
          footer={
            <Button
              variant="contained"
              startIcon={<QrCode2Icon />}
              fullWidth
              onClick={() => setQrOpen(true)}
            >
              QR посетителям
            </Button>
          }
        />
      </Box>

      <QrFullscreenDialog
        open={qrOpen}
        url={visitorLink}
        onClose={() => setQrOpen(false)}
      />
    </Container>
  )
}
