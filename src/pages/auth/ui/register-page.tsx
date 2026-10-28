import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { AuthShell, signUpWithEmail } from '@features/auth'
import { paths } from '@shared/routing/paths'

export function RegisterPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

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

    navigate(paths.cabinet.root.url(), { replace: true })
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

        <Link component={RouterLink} to={paths.auth.login.url()} variant='body2' sx={{ pt: 2 }}>
          Уже есть аккаунт?
        </Link>
      </Stack>
    </AuthShell>
  )
}
