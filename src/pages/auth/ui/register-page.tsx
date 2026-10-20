import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { AuthShell, signUpWithEmail, useAuthSession } from '@features/auth'

export function RegisterPage() {
  const navigate = useNavigate()
  const { session, ready } = useAuthSession()
  const [email, setEmail] = useState('')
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

  if (session) {
    return <Navigate to='/cabinet' replace />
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
    const { error: nextError, needsEmailConfirmation } = await signUpWithEmail(
      email,
      password,
    )
    setPending(false)

    if (nextError) {
      setError(nextError)
      return
    }

    if (needsEmailConfirmation) {
      setError(
        'Аккаунт создан, но вход без подтверждения email выключен в Supabase. Включите вход без confirm или подтвердите почту.',
      )
      return
    }

    navigate('/cabinet', { replace: true })
  }

  return (
    <AuthShell
      title='Регистрация'
      subtitle='Создайте аккаунт email и паролем '
    >
      <Stack spacing={1} component='form' onSubmit={e => void handleSubmit(e)}>
        {error ? <Alert severity='error'>{error}</Alert> : null}

        <TextField
          type='email'
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoComplete='email'
          placeholder='Email'
          fullWidth
          required
        />
        <TextField
          placeholder='Пароль'
          type='password'
          value={password}
          onChange={e => setPassword(e.target.value)}
          autoComplete='new-password'
          fullWidth
          required
        />
        <TextField
          placeholder='Пароль ещё раз'
          type='password'
          value={passwordConfirm}
          onChange={e => setPasswordConfirm(e.target.value)}
          autoComplete='new-password'
          fullWidth
          required
        />
        <Button type='submit' variant='contained' disabled={pending}>
          {pending ? 'Создаём…' : 'Зарегистрироваться'}
        </Button>

        <Link component={RouterLink} to='/auth/login' variant='body2' sx={{ pt: 2 }}>
          Уже есть аккаунт?
        </Link>
      </Stack>
    </AuthShell>
  )
}
