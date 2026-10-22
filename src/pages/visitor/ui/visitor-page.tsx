import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  getVisitorSession,
  isRunLive,
  isRunReviewable,
  REVIEW_WINDOW_MS,
  subscribeVisitorRun,
  touchRunVisitor,
  type Excursion,
  type ExcursionRun,
} from '@entities/excursion'
import { getSortedPlaces, warmExcursionImages } from '@entities/place/lib'
import { useAuthSession } from '@features/auth'
import {
  clearReviewUiState,
  readReviewUiState,
  ReviewForm,
  writeReviewUiState,
} from '@features/submit-review'
import { useHistoryOverlay } from '@shared/lib/history-overlay'
import { PageLoading } from '@shared/ui/page-loading'
import { PageShell } from '@shared/ui/page-shell'
import { ExcursionViewer } from '@widgets/excursion-viewer'

const SESSION_UNAVAILABLE_MESSAGE =
  'Сессия не найдена или уже недоступна. Попросите экскурсовода запустить снова и отсканируйте новый QR.'

function withoutPlaces(excursion: Excursion | null): Excursion | null {
  if (!excursion || Object.keys(excursion.places).length === 0) return excursion
  return { ...excursion, places: {}, placesCount: 0, routeMapUrl: '' }
}

export function VisitorPage() {
  const { runId } = useParams<{ runId: string }>()
  const { ready: authReady } = useAuthSession()
  const [loading, setLoading] = useState(true)
  const [excursion, setExcursion] = useState<Excursion | null>(null)
  const [run, setRun] = useState<ExcursionRun | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewDone, setReviewDone] = useState(false)
  const [reviewDismissed, setReviewDismissed] = useState(false)
  /** Тик часов: перерисовка в момент endsAt и конца окна отзыва. */
  const [now, setNow] = useState(() => Date.now())
  const cleanedRef = useRef(false)

  useHistoryOverlay(reviewOpen, () => setReviewOpen(false))

  useEffect(() => {
    cleanedRef.current = false
  }, [runId])

  useEffect(() => {
    // Ждём AuthProvider: иначе RPC может попасть в окно signOut протухшей сессии.
    if (!authReady) return

    if (!runId) {
      setLoading(false)
      setMessage('Ссылка на экскурсию неполная.')
      return
    }

    let cancelled = false
    let unsubscribe = () => {}
    const abortWarm = new AbortController()

    void (async () => {
      setLoading(true)
      setMessage(null)
      setExcursion(null)
      setRun(null)
      const savedReview = readReviewUiState(runId)
      setReviewDone(savedReview === 'done')
      setReviewDismissed(savedReview === 'dismissed')
      try {
        const session = await getVisitorSession(runId)
        if (cancelled) return
        if (!session) {
          setMessage(SESSION_UNAVAILABLE_MESSAGE)
          return
        }
        setExcursion(session.excursion)
        setRun(session.run)
        setNow(Date.now())

        if (session.live) {
          const places = getSortedPlaces(session.excursion.places)
          const priorityId =
            session.run.currentPlaceId &&
            places.some((entry) => entry.id === session.run.currentPlaceId)
              ? session.run.currentPlaceId
              : (places[0]?.id ?? null)
          await warmExcursionImages(places, priorityId, {
            signal: abortWarm.signal,
          })
          if (cancelled) return

          void touchRunVisitor(runId).catch(() => {
            // учёт посетителей не должен ломать просмотр
          })
        }

        unsubscribe = subscribeVisitorRun(runId, (next) => {
          if (cancelled) return
          if (!next) {
            setExcursion(null)
            setRun(null)
            setMessage(SESSION_UNAVAILABLE_MESSAGE)
            return
          }
          setRun(next)
          setNow(Date.now())
          if (!isRunLive(next)) setExcursion(withoutPlaces)
        })
      } catch (e) {
        if (cancelled) return
        setExcursion(null)
        setRun(null)
        setMessage(e instanceof Error ? e.message : 'Не удалось открыть экскурсию')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      abortWarm.abort()
      unsubscribe()
    }
  }, [runId, authReady])

  useEffect(() => {
    if (!run) return

    const endsAt = new Date(run.endsAt).getTime()
    const reviewEndsAt = endsAt + REVIEW_WINDOW_MS
    const tickAt = isRunLive(run, now) ? endsAt : reviewEndsAt
    const delay = tickAt - Date.now()

    if (delay <= 0) {
      if (Date.now() !== now) setNow(Date.now())
      return
    }

    const timer = window.setTimeout(() => setNow(Date.now()), delay + 30)
    return () => window.clearTimeout(timer)
  }, [run, now])

  useEffect(() => {
    if (!run || isRunLive(run, now)) return
    setExcursion(withoutPlaces)
  }, [run, now])

  // Сессия окончательно недоступна — локальный след один раз
  useEffect(() => {
    if (!runId || loading || cleanedRef.current) return

    const ended =
      message === SESSION_UNAVAILABLE_MESSAGE ||
      (run != null && !isRunReviewable(run, now))

    if (!ended) return

    cleanedRef.current = true
    clearReviewUiState(runId)
    setReviewDone(false)
    setReviewDismissed(false)
    setReviewOpen(false)
  }, [runId, loading, message, run, now])

  if (loading) {
    return <PageLoading />
  }

  if (!runId || !excursion || !run || !isRunReviewable(run, now)) {
    return <Unavailable message={message ?? SESSION_UNAVAILABLE_MESSAGE} />
  }

  const live = isRunLive(run, now)
  const places = getSortedPlaces(excursion.places)

  if (!live) {
    return (
      <PageShell maxWidth="sm">
        <Typography
          variant="overline"
          color="secondary.main"
          sx={{ letterSpacing: '0.18em' }}
        >
          Экскурсия завершена
        </Typography>
        <Typography variant="h4" component="h1" noWrap sx={{ mt: 0.5, mb: 1 }}>
          {excursion.title || 'Без названия'}
        </Typography>

        {reviewDone ? (
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Спасибо за отзыв и что были с нами.
          </Typography>
        ) : reviewDismissed ? (
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Спасибо, что были с нами. Можно закрыть страницу.
          </Typography>
        ) : (
          <>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
              Будем рады вашей оценке — есть около 10 минут.
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Если не хотите — нажмите «Не сейчас».
            </Typography>
            <ReviewForm
              runId={runId}
              excursionId={excursion.id}
              onSubmitted={() => {
                writeReviewUiState(runId, 'done')
                setReviewDone(true)
              }}
              onDismiss={() => {
                writeReviewUiState(runId, 'dismissed')
                setReviewDismissed(true)
              }}
            />
          </>
        )}
      </PageShell>
    )
  }

  return (
    <>
      <ExcursionViewer
        places={places}
        routeMapUrl={excursion.routeMapUrl || null}
        currentPlaceId={run.currentPlaceId}
        menuFooter={
          <Button
            variant="outlined"
            fullWidth
            startIcon={<RateReviewOutlinedIcon />}
            onClick={() => setReviewOpen(true)}
          >
            {reviewDone ? 'Ваш отзыв' : 'Оставить отзыв'}
          </Button>
        }
      />

      <Dialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Отзыв об экскурсии</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 0.5, pb: 1 }}>
            <ReviewForm
              runId={runId}
              excursionId={excursion.id}
              dense
              onSubmitted={() => {
                writeReviewUiState(runId, 'done')
                setReviewDone(true)
              }}
            />
          </Box>
        </DialogContent>
      </Dialog>
    </>
  )
}

function Unavailable({ message }: { message: string }) {
  return (
    <Box
      sx={{
        maxWidth: 600,
        mx: 'auto',
        px: 2,
        pt: { xs: 2, md: 3 },
        boxSizing: 'border-box',
      }}
    >
      <Alert severity="info">{message}</Alert>
    </Box>
  )
}
