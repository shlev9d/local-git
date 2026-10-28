import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell, signInWithEmail } from '@features/auth'
import { resolvePostLoginRedirect } from '@shared/routing/lib'
import { paths } from '@shared/routing/paths'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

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
    const from = (location.state as { from?: unknown } | null)?.from
    navigate(resolvePostLoginRedirect(from), { replace: true })
  }

  return (
    <AuthShell title="Вход" subtitle="Войдите по email, чтобы открыть кабинет.">
      <Stack spacing={1} component="form" onSubmit={e => void handleSubmit(e)}>
        {error ? <Alert severity="error">{error}</Alert> : null}

        <TextField
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoComplete="email"
          placeholder="Email"
          fullWidth
          required
        />
        <TextField
          placeholder="Пароль"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          autoComplete="current-password"
          fullWidth
          required
        />
        <Button type="submit" variant="contained" disabled={pending}>
          {pending ? 'Входим…' : 'Войти'}
        </Button>

        <Stack spacing={1} direction="row" sx={{ justifyContent: 'space-between', pt: 2 }}>
          <Link component={RouterLink} to={paths.auth.forgotPassword.url()} variant="body2">
            Забыли пароль?
          </Link>
          <Link component={RouterLink} to={paths.auth.register.url()} variant="body2">
            Создать аккаунт
          </Link>
        </Stack>
      </Stack>
    </AuthShell>
  )
}
