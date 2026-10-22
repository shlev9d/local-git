import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  getVisitorSession,
  isRunLive,
  isRunReviewable,
  REVIEW_WINDOW_MS,
  subscribeRun,
  touchRunVisitor,
  type Excursion,
  type ExcursionRun,
} from '@entities/excursion'
import { getSortedPlaces, warmExcursionImages } from '@entities/place/lib'
import { readReviewUiState, ReviewForm, writeReviewUiState } from '@features/submit-review'
import { useHistoryOverlay } from '@shared/lib/history-overlay'
import { ExcursionViewer } from '@widgets/excursion-viewer'

export function VisitorPage() {
  const { runId } = useParams<{ runId: string }>()
  const [loading, setLoading] = useState(true)
  const [excursion, setExcursion] = useState<Excursion | null>(null)
  const [run, setRun] = useState<ExcursionRun | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewDone, setReviewDone] = useState(false)
  const [reviewDismissed, setReviewDismissed] = useState(false)
  /** Тик часов: перерисовка в момент endsAt и конца окна отзыва. */
  const [now, setNow] = useState(() => Date.now())

  useHistoryOverlay(reviewOpen, () => setReviewOpen(false))

  useEffect(() => {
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
      const savedReview = readReviewUiState(runId)
      setReviewDone(savedReview === 'done')
      setReviewDismissed(savedReview === 'dismissed')
      try {
        const session = await getVisitorSession(runId)
        if (cancelled) return
        if (!session) {
          setExcursion(null)
          setRun(null)
          setMessage(
            'Сессия не найдена или уже недоступна. Попросите экскурсовода запустить снова и отсканируйте новый QR.',
          )
          setLoading(false)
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

        setLoading(false)

        unsubscribe = subscribeRun(runId, (next) => {
          if (cancelled) return
          if (!next) {
            setRun(null)
            setMessage('Сессия больше недоступна.')
            return
          }
          setRun(next)
          setNow(Date.now())
          // После стопа контент не нужен — оставляем заголовок
          if (!isRunLive(next)) {
            setExcursion((prev) =>
              prev
                ? { ...prev, places: {}, placesCount: 0, routeMapUrl: '' }
                : prev,
            )
          }
        })
      } catch (e) {
        if (cancelled) return
        setMessage(e instanceof Error ? e.message : 'Не удалось открыть экскурсию')
        setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      abortWarm.abort()
      unsubscribe()
    }
  }, [runId])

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

  // Как только сессия не live — контент точек убираем из UI-состояния
  useEffect(() => {
    if (!run || isRunLive(run, now)) return
    setExcursion((prev) =>
      prev && Object.keys(prev.places).length > 0
        ? { ...prev, places: {}, placesCount: 0, routeMapUrl: '' }
        : prev,
    )
  }, [run, now])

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
        <Typography variant="body2" color="text.secondary" textAlign="center">
          Загрузка экскурсии…
        </Typography>
      </Box>
    )
  }

  if (!runId || !excursion || !run || !isRunReviewable(run, now)) {
    return (
      <Unavailable
        title={excursion?.title}
        message={
          message ??
          (run && !isRunReviewable(run, now)
            ? 'Время на отзыв истекло.'
            : 'Экскурсия сейчас недоступна. Дождитесь нового запуска от экскурсовода.')
        }
      />
    )
  }

  const live = isRunLive(run, now)
  const places = getSortedPlaces(excursion.places)

  if (!live) {
    return (
      <Container maxWidth="sm" sx={{ py: { xs: 4, md: 8 } }}>
        <Typography
          variant="overline"
          color="secondary.main"
          sx={{ letterSpacing: '0.18em' }}
        >
          Экскурсия завершена
        </Typography>
        <Typography variant="h4" component="h1" sx={{ mt: 0.5, mb: 1 }}>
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
      </Container>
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

function Unavailable({
  title,
  message,
}: {
  title?: string
  message: string
}) {
  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      {title ? (
        <Typography variant="h5" component="h1" sx={{ mb: 2 }}>
          {title}
        </Typography>
      ) : null}
      <Alert severity="info">{message}</Alert>
    </Container>
  )
}
