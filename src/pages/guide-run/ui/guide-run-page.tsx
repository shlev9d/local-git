import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router-dom'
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
import { getSortedPlaces, usePlaceBrowser, warmExcursionImages } from '@entities/place/lib'
import { useCabinetData } from '@pages/cabinet-list/model'
import {
  formatClock,
  formatCompactDate,
  formatElapsed,
} from '@shared/lib/format-date'
import { PageLoading, usePageLoadingOverlay } from '@shared/ui/page-loading'
import { PageShell } from '@shared/ui/page-shell'
import { ImageViewer } from '@widgets/place-section'
import { QrFullscreenDialog } from '@widgets/run-qr-panel'
import { RunTimelineReport } from '@widgets/run-timeline-report'
import {
  countMobileFabs,
  mobileFabClearancePr,
  SideMenu,
  SideMenuLayout,
} from '@widgets/side-menu'

export function GuideRunPage() {
  const { runId } = useParams<{ runId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const pageLoading = usePageLoadingOverlay()
  const { guidePayload, setGuidePayload, setActiveRuns } = useCabinetData()
  const keepLoadingRef = useRef(
    Boolean((location.state as { keepLoading?: boolean } | null)?.keepLoading),
  )
  const cached = runId && guidePayload?.run.id === runId ? guidePayload : null
  const [loading, setLoading] = useState(() => !cached)
  const [excursion, setExcursion] = useState<Excursion | null>(() => cached?.excursion ?? null)
  const [run, setRun] = useState<ExcursionRun | null>(() => cached?.run ?? null)
  const [error, setError] = useState<string | null>(null)
  const [stopping, setStopping] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [report, setReport] = useState<RunTimelineEvent[] | null>(null)
  const [logging, setLogging] = useState(false)
  const lastLoggedPlaceIdRef = useRef<string | null>(
    cached?.run.currentPlaceId ?? null,
  )
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!keepLoadingRef.current) return
    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, navigate])

  const places = excursion ? getSortedPlaces(excursion.places) : []
  const beaconFocusId = run?.currentPlaceId ?? lastLoggedPlaceIdRef.current
  const {
    activeId,
    browsePlace,
    active,
    activeIndex,
    resolvedFocusId,
    awayFromFocus,
  } = usePlaceBrowser({
    places,
    focusId: beaconFocusId,
    scrollRef,
    enabled: !loading && !report && Boolean(run && isRunLive(run)),
  })

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!runId) {
      setLoading(false)
      setError('Сессия не указана.')
      if (keepLoadingRef.current) pageLoading.hide()
      return
    }

    let cancelled = false
    let unsubscribe = () => {}
    const abortWarm = new AbortController()
    const hasCache = Boolean(guidePayload?.run.id === runId)

    function finishLoading() {
      if (cancelled) return
      setLoading(false)
      if (keepLoadingRef.current) pageLoading.hide()
    }

    void (async () => {
      if (!hasCache) {
        setLoading(true)
        setError(null)
        setReport(null)
      }
      try {
        const payload = await getGuideRunPayload(runId)
        if (cancelled) return
        if (!payload) {
          setExcursion(null)
          setRun(null)
          setGuidePayload(null)
          setError('Сессия не найдена, уже завершена или принадлежит другому гиду.')
          finishLoading()
          return
        }
        setExcursion(payload.excursion)
        setRun(payload.run)
        setGuidePayload(payload)
        const sorted = getSortedPlaces(payload.excursion.places)
        const startId =
          (payload.run.currentPlaceId && sorted.some(p => p.id === payload.run.currentPlaceId)
            ? payload.run.currentPlaceId
            : null) ??
          sorted[0]?.id ??
          ''
        lastLoggedPlaceIdRef.current = startId || null

        if (hasCache) {
          finishLoading()
          void warmExcursionImages(sorted, startId || null, { signal: abortWarm.signal })
        } else {
          await warmExcursionImages(sorted, startId || null, { signal: abortWarm.signal })
          if (cancelled) return
          finishLoading()
        }

        unsubscribe = subscribeRun(runId, next => {
          if (cancelled) return
          if (!next || !isRunLive(next)) {
            setRun(next)
            if (!report) {
              setError('Экскурсия остановлена или время сессии истекло.')
            }
          } else {
            setRun(next)
            setGuidePayload(prev => (prev ? { ...prev, run: next } : prev))
            setError(null)
          }
        })
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'Не удалось открыть сессию')
        finishLoading()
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

  useEffect(() => {
    setGalleryIndex(null)
  }, [activeId])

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
    browsePlace(next.id)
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
      setGuidePayload(null)
      setActiveRuns([])
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось остановить')
    } finally {
      setStopping(false)
    }
  }

  if (loading) {
    return keepLoadingRef.current ? null : <PageLoading />
  }

  if (report) {
    return (
      <PageShell maxWidth='sm'>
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
      </PageShell>
    )
  }

  if (error || !excursion || !run || !isRunLive(run)) {
    return (
      <PageShell maxWidth='sm'>
        <Alert severity='info' sx={{ mb: 2 }}>
          {error ?? 'Сессия недоступна.'}
        </Alert>
        <Button component={RouterLink} to='/cabinet' startIcon={<ArrowBackIcon />}>
          В кабинет
        </Button>
      </PageShell>
    )
  }

  const visitorLink = visitorUrl(run.id)
  const focusIndex = places.findIndex(entry => entry.id === resolvedFocusId)
  const isLastFocus = focusIndex >= 0 && focusIndex === places.length - 1
  const hasGallery = Boolean(active && active.place.images.length > 0)
  const mobileFabCount = countMobileFabs({ qr: true, gallery: hasGallery })

  return (
    <>
      <PageShell
        maxWidth='lg'
        contentRef={scrollRef}
        header={
          <>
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
              <Button
                variant='contained'
                color='inherit'
                disabled={stopping || logging}
                onClick={() => void handleStop()}
              >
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
                      {formatCompactDate(run.startedAt)} / {formatClock(run.startedAt)} –{' '}
                      {formatClock(run.endsAt)}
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
          </>
        }
        footer={
          <Stack
            direction='row'
            spacing={1.5}
            sx={{
              pr: { xs: mobileFabClearancePr(mobileFabCount), md: 0 },
              minHeight: { xs: 40, md: 'auto' },
              alignItems: 'center',
            }}
          >
            {awayFromFocus ? (
              <Button
                variant='outlined'
                onClick={() => resolvedFocusId && browsePlace(resolvedFocusId)}
              >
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
        }
      >
        <SideMenuLayout
          mainSx={{ py: { xs: 1, md: 2 } }}
          menu={
            <SideMenu
              places={places}
              activeId={active?.id ?? ''}
              focusId={resolvedFocusId}
              onSelect={browsePlace}
              routeMapUrl={excursion.routeMapUrl || null}
              onQrClick={() => setQrOpen(true)}
              onGalleryClick={hasGallery ? () => setGalleryIndex(0) : undefined}
            />
          }
        >
          {active ? (
            <Box component='main'>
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
        </SideMenuLayout>
      </PageShell>

      <QrFullscreenDialog open={qrOpen} url={visitorLink} onClose={() => setQrOpen(false)} />
      <ImageViewer
        images={active?.place.images ?? []}
        index={galleryIndex}
        onIndexChange={setGalleryIndex}
        onClose={() => setGalleryIndex(null)}
      />
    </>
  )
}
