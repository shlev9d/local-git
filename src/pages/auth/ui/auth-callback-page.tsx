import { Navigate } from 'react-router-dom'
import { paths } from '@shared/routing/paths'

/** Confirm email выключен — callback не используем. Раскомментировать при возврате confirm. */
export function AuthCallbackPage() {
  return <Navigate to={paths.auth.login.url()} replace />
}
