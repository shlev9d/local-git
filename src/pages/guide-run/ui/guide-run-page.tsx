import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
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
import { getSortedPlaces, warmExcursionImages } from '@entities/place/lib'
import { hideScrollbarSx } from '@shared/lib/hide-scrollbar'
import { ImageViewer } from '@widgets/place-section'
import { QrFullscreenDialog } from '@widgets/run-qr-panel'
import { RunTimelineReport } from '@widgets/run-timeline-report'
import { SideMenu } from '@widgets/side-menu'
import { Chip, IconButton } from '@mui/material'

function formatDate(iso: string): string {
  try {
    const d = new Date(iso)
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const yy = String(d.getFullYear()).slice(-2)
    return `${dd}.${mm}.${yy}`
  } catch {
    return iso
  }
}

function formatClock(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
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
  const [loading, setLoading] = useState(true)
  const [excursion, setExcursion] = useState<Excursion | null>(null)
  const [run, setRun] = useState<ExcursionRun | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stopping, setStopping] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)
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
    const abortWarm = new AbortController()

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
          setError('Сессия не найдена, уже завершена или принадлежит другому гиду.')
          setLoading(false)
          return
        }
        setExcursion(payload.excursion)
        setRun(payload.run)
        const sorted = getSortedPlaces(payload.excursion.places)
        const startId =
          (payload.run.currentPlaceId && sorted.some(p => p.id === payload.run.currentPlaceId)
            ? payload.run.currentPlaceId
            : null) ??
          sorted[0]?.id ??
          ''
        setActiveId(startId)
        lastLoggedPlaceIdRef.current = startId

        await warmExcursionImages(sorted, startId || null, {
          signal: abortWarm.signal,
        })
        if (cancelled) return
        setLoading(false)

        unsubscribe = subscribeRun(runId, next => {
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
      abortWarm.abort()
      unsubscribe()
    }
    // report в subscribe намеренно не в deps — только флаг при стопе
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId])

  const places = excursion ? getSortedPlaces(excursion.places) : []

  useEffect(() => {
    if (places.length === 0) return
    if (!places.some(entry => entry.id === activeId)) {
      setActiveId(places[0].id)
    }
  }, [places, activeId])

  useEffect(() => {
    if (!activeId || report) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeId, report])

  useEffect(() => {
    setGalleryIndex(null)
  }, [activeId])

  const placesWarmKey = places
    .map((entry) => `${entry.id}:${entry.place.images.map((image) => image.link).join(',')}`)
    .join('|')

  useEffect(() => {
    if (!activeId || places.length === 0 || report) return
    const abort = new AbortController()
    void warmExcursionImages(places, activeId, {
      timeoutMs: 0,
      signal: abort.signal,
    })
    return () => abort.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, placesWarmKey, report])

  /** Меню — только просмотр подсказок, маяк группы не двигаем. */
  function browsePlace(placeId: string) {
    setActiveId(placeId)
  }

  /** «Дальше» — сдвигает актуальную точку группы (+ открывает её гиду). */
  async function advanceGroupPlace() {
    if (!run || logging) return
    const focusId = run.currentPlaceId ?? lastLoggedPlaceIdRef.current
    const index = places.findIndex(entry => entry.id === focusId)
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
      setRun(prev => (prev ? { ...prev, currentPlaceId: next.id } : prev))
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
      <Box
        sx={{
          minHeight: '40vh',
          display: 'grid',
          placeItems: 'center',
          gap: 1.5,
          px: 2,
        }}
      >
        <CircularProgress size={32} />
        <Typography variant='body2' color='text.secondary' textAlign='center'>
          Загрузка экскурсии…
        </Typography>
      </Box>
    )
  }

  if (report) {
    return (
      <Container maxWidth='sm' sx={{ py: 8 }}>
        <Typography variant='overline' color='secondary.main' sx={{ letterSpacing: '0.18em' }}>
          Отчёт по времени
        </Typography>
        <Typography variant='h4' component='h1' sx={{ mt: 0.5, mb: 1 }}>
          {excursion?.title || 'Экскурсия'}
        </Typography>
        <Typography variant='body2' color='text.secondary' sx={{ mb: 3 }}>
          Сессия завершена. Таймлайн переходов:
        </Typography>
        <Box sx={{ mb: 4 }}>
          <RunTimelineReport events={report} />
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button component={RouterLink} to='/cabinet' variant='contained' startIcon={<ArrowBackIcon />}>
            В кабинет
          </Button>
          {excursion ? (
            <Button component={RouterLink} to={`/cabinet/excursions/${excursion.id}/reports`} variant='outlined'>
              Все отчёты
            </Button>
          ) : null}
        </Stack>
      </Container>
    )
  }

  if (error || !excursion || !run || !isRunLive(run)) {
    return (
      <Container maxWidth='sm' sx={{ py: 8 }}>
        <Alert severity='info' sx={{ mb: 2 }}>
          {error ?? 'Сессия недоступна.'}
        </Alert>
        <Button component={RouterLink} to='/cabinet' startIcon={<ArrowBackIcon />}>
          В кабинет
        </Button>
      </Container>
    )
  }

  const activeIndex = places.findIndex(entry => entry.id === activeId)
  const active = activeIndex >= 0 ? places[activeIndex] : (places[0] ?? null)
  const visitorLink = visitorUrl(run.id)
  const focusId = run.currentPlaceId ?? lastLoggedPlaceIdRef.current
  const focusIndex = places.findIndex(entry => entry.id === focusId)
  const isLastFocus = focusIndex >= 0 && focusIndex === places.length - 1
  const viewingAwayFromFocus = Boolean(focusId) && focusId !== activeId
  const hasGallery = Boolean(active && active.place.images.length > 0)
  // burger + QR + опционально галерея; 48 ≈ кнопка+зазор, +16 под right inset FAB
  const mobileFabCount = 2 + (hasGallery ? 1 : 0)
  const bottomActionsPrXs = `${16 + mobileFabCount * 48}px`

  return (
    <Container
      maxWidth='lg'
      sx={{
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        pt: { xs: 2, md: 3 },
        pb: { xs: 2, md: 3 },
        px: { xs: 2, md: 3 },
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <Box sx={{ flexShrink: 0 }}>
        <Stack
          direction='row'
          spacing={1}
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction='row' spacing={1}>
            <IconButton component={RouterLink} to='/cabinet' sx={{ alignSelf: 'flex-start' }}>
              <ArrowBackIcon />
            </IconButton>
            <Typography variant='overline' color='secondary.main'>
              {excursion.title || 'Без названия'}
            </Typography>
          </Stack>
          <Button variant='contained' color='inherit' disabled={stopping || logging} onClick={() => void handleStop()}>
            {stopping ? 'Остановка…' : 'Остановить'}
          </Button>
        </Stack>

        <Box sx={{ mt: 1, mb: 1 }}>
          <Chip
            label={
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  width: 1,
                  gap: 1.5,
                }}
              >
                <Box component='span'>
                  {formatDate(run.startedAt)} / {formatClock(run.startedAt)} – {formatClock(run.endsAt)}
                </Box>
                <Box component='span' sx={{ flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                  {formatElapsed(run.startedAt, nowMs)}
                </Box>
              </Box>
            }
            color='secondary'
            variant='outlined'
            size='small'
            sx={{
              width: { xs: 1, sm: 'auto' },
              minWidth: { sm: 500 },
              '& .MuiChip-label': { width: 1, px: 1.5 },
            }}
          />
        </Box>
      </Box>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
          ...hideScrollbarSx,
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 280px' },
            gap: { xs: 2, md: 4 },
            alignItems: 'start',
          }}
        >
          <Box component='main' sx={{ py: { xs: 1, md: 2 } }}>
            {active ? (
              <Box>
                <Typography variant='overline' color='secondary.main' sx={{ letterSpacing: '0.12em' }}>
                  Точка {activeIndex >= 0 ? activeIndex + 1 : 1} - {active.place.title || 'Точка'}
                </Typography>

                {active.place.hints.trim() ? (
                  <Typography variant='body1' sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                    {active.place.hints}
                  </Typography>
                ) : (
                  <Typography variant='body2' color='text.secondary'>
                    Нет подсказок для этой точки. Добавьте их в редакторе.
                  </Typography>
                )}
              </Box>
            ) : (
              <Typography color='text.secondary'>Нет точек маршрута.</Typography>
            )}
          </Box>

          <SideMenu
            places={places}
            activeId={active?.id ?? ''}
            focusId={focusId}
            onSelect={browsePlace}
            routeMapUrl={excursion.routeMapUrl || null}
            onQrClick={() => setQrOpen(true)}
            onGalleryClick={hasGallery ? () => setGalleryIndex(0) : undefined}
          />
        </Box>
      </Box>

      <Stack
        direction='row'
        spacing={1.5}
        sx={{
          flexShrink: 0,
          pt: 2,
          pr: { xs: bottomActionsPrXs, md: 0 },
          minHeight: { xs: 40, md: 'auto' },
          alignItems: 'center',
        }}
      >
        {viewingAwayFromFocus ? (
          <Button variant='outlined' onClick={() => focusId && browsePlace(focusId)}>
            К актуальной точке
          </Button>
        ) : (
          <Button
            variant='contained'
            disabled={stopping || logging || places.length === 0}
            onClick={() => void advanceGroupPlace()}
            sx={{ minWidth: 160 }}
          >
            {isLastFocus ? 'Завершить' : 'Дальше'}
          </Button>
        )}
      </Stack>

      <QrFullscreenDialog open={qrOpen} url={visitorLink} onClose={() => setQrOpen(false)} />
      <ImageViewer
        images={active?.place.images ?? []}
        index={galleryIndex}
        onIndexChange={setGalleryIndex}
        onClose={() => setGalleryIndex(null)}
      />
    </Container>
  )
}
