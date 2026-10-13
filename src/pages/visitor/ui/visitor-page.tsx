import Alert from '@mui/material/Alert'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import { useParams } from 'react-router-dom'
import { getExcursion, isExcursionRunning } from '@entities/excursion/model'
import { getSortedPlaces } from '@entities/place/lib'
import { ExcursionViewer } from '@widgets/excursion-viewer'

export function VisitorPage() {
  const { excursionId } = useParams<{ excursionId: string }>()

  if (!excursionId) {
    return <Unavailable message="Ссылка на экскурсию неполная." />
  }

  const excursion = getExcursion(excursionId)

  if (!excursion) {
    return (
      <Unavailable message="Экскурсия не найдена или данные недоступны в этом браузере." />
    )
  }

  if (!isExcursionRunning(excursionId)) {
    return (
      <Unavailable
        title={excursion.title}
        message="Экскурсия сейчас не запущена. Дождитесь старта от экскурсовода и отсканируйте QR снова."
      />
    )
  }

  const places = getSortedPlaces(excursion.places)

  return (
    <ExcursionViewer
      title={excursion.title}
      subtitle={`${excursion.durationMinutes} мин · ${places.length} точек`}
      places={places}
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
