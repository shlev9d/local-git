import { Navigate } from 'react-router-dom'

/** Confirm email выключен — callback не используем. Раскомментировать при возврате confirm. */
export function AuthCallbackPage() {
  return <Navigate to="/auth/login" replace />
}
