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
  formatDateTimeRange,
  formatElapsed,
} from '@shared/lib/format-date'
import { isEmptyRichText } from '@shared/lib/rich-text'
import { paths } from '@shared/routing/paths'
import { usePageLoadingOverlay } from '@shared/ui/page-loading'
import { PageShell } from '@shared/ui/page-shell'
import { RichTextView } from '@shared/ui/rich-text-view'
import { ImageViewer } from '@widgets/place-section'
import { QrFullscreenDialog } from '@widgets/run-qr-panel'
import { RunTimelineReport } from '@widgets/run-timeline-report'
import {
  countMobileFabs,
  mobileRunFooterSx,
  SideMenu,
  SideMenuLayout,
} from '@widgets/side-menu'

export function GuideRunPage() {
  const { runId } = useParams<{ runId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const pageLoading = usePageLoadingOverlay()
  const { excursions, activeRuns, setActiveRuns, refresh } = useCabinetData()
  const keepLoadingRef = useRef(
    Boolean((location.state as { keepLoading?: boolean } | null)?.keepLoading),
  )

  const runFromCtx = runId ? (activeRuns.find(item => item.id === runId) ?? null) : null
  const excursionFromCtx = runFromCtx
    ? (excursions.find(item => item.id === runFromCtx.excursionId) ?? null)
    : null

  const [excursion] = useState<Excursion | null>(() => excursionFromCtx)
  const [run, setRun] = useState<ExcursionRun | null>(() => runFromCtx)
  const [booting, setBooting] = useState(() => Boolean(keepLoadingRef.current))
  const [error, setError] = useState<string | null>(() =>
    runId && (!runFromCtx || !excursionFromCtx) ? 'Сессия не найдена, уже завершена или принадлежит другому гиду.' : null,
  )
  const [stopping, setStopping] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [report, setReport] = useState<RunTimelineEvent[] | null>(null)
  const [logging, setLogging] = useState(false)
  const lastLoggedPlaceIdRef = useRef<string | null>(runFromCtx?.currentPlaceId ?? null)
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
    enabled: !booting && !report && Boolean(run && isRunLive(run)),
  })

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!runId) {
      setError('Сессия не указана.')
      setBooting(false)
      if (keepLoadingRef.current) pageLoading.hide()
      return
    }

    if (!run || !excursion) {
      setBooting(false)
      if (keepLoadingRef.current) pageLoading.hide()
      return
    }

    let cancelled = false
    let unsubscribe = () => {}
    const abortWarm = new AbortController()
    const sorted = getSortedPlaces(excursion.places)
    const startId =
      (run.currentPlaceId && sorted.some(p => p.id === run.currentPlaceId)
        ? run.currentPlaceId
        : null) ??
      sorted[0]?.id ??
      ''
    lastLoggedPlaceIdRef.current = startId || null

    void (async () => {
      try {
        if (keepLoadingRef.current) {
          await warmExcursionImages(sorted, startId || null, { signal: abortWarm.signal })
        } else {
          void warmExcursionImages(sorted, startId || null, { signal: abortWarm.signal })
        }
      } finally {
        if (!cancelled) {
          setBooting(false)
          if (keepLoadingRef.current) pageLoading.hide()
        }
      }
    })()

    unsubscribe = subscribeRun(runId, next => {
      if (cancelled) return
      if (!next || !isRunLive(next)) {
        setRun(next)
        if (!report) {
          setError('Экскурсия остановлена или время сессии истекло.')
        }
      } else {
        setRun(next)
        setActiveRuns([next])
        setError(null)
      }
    })

    return () => {
      cancelled = true
      abortWarm.abort()
      unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId])

  useEffect(() => {
    setGalleryIndex(null)
  }, [activeId])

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
      const nextRun = { ...run, currentPlaceId: next.id }
      setRun(nextRun)
      setActiveRuns([nextRun])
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
      setActiveRuns([])
      setError(null)
      void refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось остановить')
    } finally {
      setStopping(false)
    }
  }

  if (booting) {
    return null
  }

  if (report) {
    return (
      <PageShell maxWidth='sm'>
        <Typography variant='overline' color='secondary.main' sx={{ letterSpacing: '0.18em' }}>
          Отчёт по времени
        </Typography>
        <Typography variant='h4' component='h1' noWrap sx={{ mt: 0.5, mb: 1 }}>
          {excursion?.title || 'Экскурсия'}
        </Typography>
        <Typography variant='body2' color='text.secondary' sx={{ mb: 3 }}>
          Сессия завершена. Таймлайн переходов:
        </Typography>
        <Box sx={{ mb: 4 }}>
          <RunTimelineReport events={report} />
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button component={RouterLink} to={paths.cabinet.root.url()} variant='contained' startIcon={<ArrowBackIcon />}>
            В кабинет
          </Button>
          {excursion ? (
            <Button
              component={RouterLink}
              to={paths.cabinet.excursions.reports.url({ id: excursion.id })}
              variant='outlined'
            >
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
        <Button component={RouterLink} to={paths.cabinet.root.url()} startIcon={<ArrowBackIcon />}>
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
        sx={{ pb: { xs: 0, md: 3 } }}
        footerSx={{ py: 1 }}
        header={
          <>
            <Stack
              direction='row'
              spacing={1}
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                minWidth: 0,
              }}
            >
              <Stack direction='row' spacing={1} sx={{ minWidth: 0, alignItems: 'center', flex: 1 }}>
                <IconButton component={RouterLink} to={paths.cabinet.root.url()} sx={{ flexShrink: 0 }}>
                  <ArrowBackIcon />
                </IconButton>
                <Typography variant='overline' color='secondary.main' noWrap sx={{ minWidth: 0 }}>
                  {excursion.title || 'Без названия'}
                </Typography>
              </Stack>
              <Button
                variant='contained'
                color='inherit'
                disabled={stopping || logging}
                onClick={() => void handleStop()}
                sx={{ flexShrink: 0 }}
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
                      {formatDateTimeRange(run.startedAt, run.endsAt)}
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
          <Stack direction='row' spacing={1.5} sx={mobileRunFooterSx(mobileFabCount)}>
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
              <Typography
                variant='overline'
                color='secondary.main'
                noWrap
                sx={{ letterSpacing: '0.12em' }}
              >
                Точка {activeIndex >= 0 ? activeIndex + 1 : 1} - {active.place.title || 'Точка'}
              </Typography>

              {isEmptyRichText(active.place.hints) ? (
                <Typography variant='body2' color='text.secondary'>
                  Нет подсказок для этой точки. Добавьте их в редакторе.
                </Typography>
              ) : (
                <RichTextView value={active.place.hints} />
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
