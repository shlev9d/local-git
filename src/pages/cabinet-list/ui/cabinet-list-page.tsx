import AddIcon from '@mui/icons-material/Add'
import LogoutIcon from '@mui/icons-material/Logout'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
  createExcursion,
  listExcursions,
  removeExcursion,
  type Excursion,
} from '@entities/excursion'
import { logoutCabinet } from '@features/auth'
import {
  getRunningExcursionId,
  startExcursion,
  stopExcursion,
  visitorUrl,
} from '@features/start-excursion'
import { RunQrPanel } from '@widgets/run-qr-panel'

function formatUpdatedAt(iso: string): string {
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

export function CabinetListPage() {
  const navigate = useNavigate()
  const [excursions, setExcursions] = useState(listExcursions)
  const [runningId, setRunningId] = useState<string | null>(getRunningExcursionId)

  function handleCreate() {
    const created = createExcursion()
    navigate(`/cabinet/excursions/${created.id}`)
  }

  function handleLogout() {
    logoutCabinet()
    navigate('/', { replace: true })
  }

  function handleDelete(excursion: Excursion) {
    if (!window.confirm(`Удалить экскурсию «${excursion.title}»?`)) return
    removeExcursion(excursion.id)
    setRunningId(getRunningExcursionId())
    setExcursions(listExcursions())
  }

  function handleStart(excursion: Excursion) {
    startExcursion(excursion.id)
    setRunningId(excursion.id)
  }

  function handleStop() {
    stopExcursion()
    setRunningId(null)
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
            Создавайте и редактируйте маршруты. Данные хранятся локально в
            браузере.
          </Typography>
        </Box>
        <IconButton
          aria-label="Выйти"
          onClick={handleLogout}
          sx={{ mt: 0.5 }}
        >
          <LogoutIcon />
        </IconButton>
      </Stack>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ mb: 3 }}
      >
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreate}
        >
          Создать экскурсию
        </Button>
      </Stack>

      <Stack divider={<Divider />} spacing={0}>
        {excursions.map((excursion) => {
          const isRunning = runningId === excursion.id
          const url = visitorUrl(excursion.id)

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
                    {formatUpdatedAt(excursion.updatedAt)}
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
                  {isRunning ? (
                    <Button
                      variant="contained"
                      color="inherit"
                      size="small"
                      onClick={handleStop}
                    >
                      Остановить
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => handleStart(excursion)}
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
                    onClick={() => handleDelete(excursion)}
                  >
                    Удалить
                  </Button>
                </Stack>
              </Stack>

              {isRunning ? <RunQrPanel url={url} /> : null}
            </Box>
          )
        })}
      </Stack>

      {excursions.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          Пока нет экскурсий. Создайте первую.
        </Typography>
      ) : null}
    </Container>
  )
}
