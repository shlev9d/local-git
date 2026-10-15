import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { AuthShell, requestPasswordReset } from '@features/auth'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setInfo(null)
    setPending(true)
    const { error: nextError } = await requestPasswordReset(email)
    setPending(false)
    if (nextError) {
      setError(nextError)
      return
    }
    setInfo('Если такой email есть, мы отправили ссылку для сброса пароля.')
  }

  return (
    <AuthShell
      title="Сброс пароля"
      subtitle="Укажите email — пришлём ссылку для нового пароля."
    >
      <Stack spacing={3} component="form" onSubmit={(e) => void handleSubmit(e)}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        {info ? <Alert severity="success">{info}</Alert> : null}

        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          fullWidth
          required
          disabled={Boolean(info)}
        />
        {!info ? (
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={pending}
          >
            {pending ? 'Отправляем…' : 'Отправить ссылку'}
          </Button>
        ) : null}

        <Link component={RouterLink} to="/auth/login" variant="body2">
          Назад ко входу
        </Link>
      </Stack>
    </AuthShell>
  )
}
