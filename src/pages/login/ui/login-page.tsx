import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  DEMO_LOGIN,
  DEMO_PASSWORD,
  isCabinetAuthenticated,
  loginCabinet,
} from '@features/auth/model'

export function LoginPage() {
  const navigate = useNavigate()
  const [login, setLogin] = useState(DEMO_LOGIN)
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const [error, setError] = useState<string | null>(null)

  if (isCabinetAuthenticated()) {
    return <Navigate to="/cabinet" replace />
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (loginCabinet(login, password)) {
      navigate('/cabinet', { replace: true })
      return
    }
    setError('Неверный логин или пароль. Для демо: alisa / demo')
  }

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 6, md: 10 } }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 },
          border: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Stack spacing={3} component="form" onSubmit={handleSubmit}>
          <Box>
            <Typography variant="overline" color="secondary.main">
              Кабинет экскурсовода
            </Typography>
            <Typography variant="h4" component="h1" sx={{ mt: 0.5 }}>
              Вход
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Тестовая авторизация. Логин <strong>{DEMO_LOGIN}</strong>, пароль{' '}
              <strong>{DEMO_PASSWORD}</strong>.
            </Typography>
          </Box>

          {error ? <Alert severity="error">{error}</Alert> : null}

          <TextField
            label="Логин"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            autoComplete="username"
            fullWidth
            required
          />
          <TextField
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            fullWidth
            required
          />
          <Button type="submit" variant="contained" size="large">
            Войти
          </Button>
        </Stack>
      </Paper>
    </Container>
  )
}
