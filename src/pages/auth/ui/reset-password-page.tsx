import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
  AuthShell,
  updatePassword,
  useAuthSession,
} from '@features/auth'

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const { session, ready } = useAuthSession()
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (!ready) {
    return (
      <Box sx={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (password !== passwordConfirm) {
      setError('Пароли не совпадают')
      return
    }
    if (password.length < 6) {
      setError('Пароль — минимум 6 символов')
      return
    }

    setPending(true)
    const { error: nextError } = await updatePassword(password)
    setPending(false)
    if (nextError) {
      setError(nextError)
      return
    }
    navigate('/cabinet', { replace: true })
  }

  if (!session) {
    return (
      <AuthShell
        title="Ссылка недействительна"
        subtitle="Откройте письмо ещё раз или запросите новую ссылку."
      >
        <Stack spacing={2}>
          <Alert severity="warning">
            Нет активной сессии сброса. Запросите письмо снова.
          </Alert>
          <Link
            component={RouterLink}
            to="/auth/forgot-password"
            variant="body2"
          >
            Забыли пароль?
          </Link>
          <Link component={RouterLink} to="/auth/login" variant="body2">
            Войти
          </Link>
        </Stack>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Новый пароль"
      subtitle="Придумайте пароль для входа в кабинет."
    >
      <Stack spacing={3} component="form" onSubmit={(e) => void handleSubmit(e)}>
        {error ? <Alert severity="error">{error}</Alert> : null}

        <TextField
          label="Новый пароль"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          fullWidth
          required
        />
        <TextField
          label="Пароль ещё раз"
          type="password"
          value={passwordConfirm}
          onChange={(e) => setPasswordConfirm(e.target.value)}
          autoComplete="new-password"
          fullWidth
          required
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={pending}
        >
          {pending ? 'Сохраняем…' : 'Сохранить пароль'}
        </Button>
      </Stack>
    </AuthShell>
  )
}
