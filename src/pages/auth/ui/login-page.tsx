import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import {
  AuthShell,
  signInWithEmail,
  useAuthSession,
} from '@features/auth'

export function LoginPage() {
  const navigate = useNavigate()
  const { session, ready } = useAuthSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (!ready) {
    return (
      <Box sx={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  if (session) {
    return <Navigate to="/cabinet" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    const { error: nextError } = await signInWithEmail(email, password)
    setPending(false)
    if (nextError) {
      setError(nextError)
      return
    }
    navigate('/cabinet', { replace: true })
  }

  return (
    <AuthShell
      title="Вход"
      subtitle="Войдите по email, чтобы открыть кабинет экскурсовода."
    >
      <Stack spacing={3} component="form" onSubmit={(e) => void handleSubmit(e)}>
        {error ? <Alert severity="error">{error}</Alert> : null}

        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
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
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={pending}
        >
          {pending ? 'Входим…' : 'Войти'}
        </Button>

        <Stack spacing={1}>
          <Link
            component={RouterLink}
            to="/auth/forgot-password"
            variant="body2"
          >
            Забыли пароль?
          </Link>
          <Link component={RouterLink} to="/auth/register" variant="body2">
            Создать аккаунт
          </Link>
        </Stack>
      </Stack>
    </AuthShell>
  )
}
