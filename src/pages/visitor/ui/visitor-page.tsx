import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  getExcursionForRun,
  isRunLive,
  subscribeRun,
  type Excursion,
  type ExcursionRun,
} from '@entities/excursion/model'
import { getSortedPlaces } from '@entities/place/lib'
import { ExcursionViewer } from '@widgets/excursion-viewer'

export function VisitorPage() {
  const { runId } = useParams<{ runId: string }>()
  const [loading, setLoading] = useState(true)
  const [excursion, setExcursion] = useState<Excursion | null>(null)
  const [run, setRun] = useState<ExcursionRun | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!runId) {
      setLoading(false)
      setMessage('Ссылка на экскурсию неполная.')
      return
    }

    let cancelled = false
    let unsubscribe = () => {}

    void (async () => {
      setLoading(true)
      setMessage(null)
      try {
        const payload = await getExcursionForRun(runId)
        if (cancelled) return
        if (!payload) {
          setExcursion(null)
          setRun(null)
          setMessage(
            'Сессия не найдена или уже завершена. Попросите экскурсовода запустить снова и отсканируйте новый QR.',
          )
          setLoading(false)
          return
        }
        setExcursion(payload.excursion)
        setRun(payload.run)
        setLoading(false)

        unsubscribe = subscribeRun(runId, (next) => {
          if (cancelled) return
          if (!next || !isRunLive(next)) {
            setRun(next)
            setMessage(
              'Экскурсия остановлена или время сессии истекло.',
            )
          } else {
            setRun(next)
            setMessage(null)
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
      unsubscribe()
    }
  }, [runId])

  if (loading) {
    return (
      <Box sx={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  if (message || !excursion || !run || !isRunLive(run)) {
    return (
      <Unavailable
        title={excursion?.title}
        message={
          message ??
          'Экскурсия сейчас недоступна. Дождитесь нового запуска от экскурсовода.'
        }
      />
    )
  }

  const places = getSortedPlaces(excursion.places)

  return (
    <ExcursionViewer
      title={excursion.title}
      subtitle={`${excursion.durationMinutes} мин · ${places.length} точек`}
      places={places}
      routeMapUrl={excursion.routeMapUrl || null}
    />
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
