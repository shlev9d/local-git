import { Navigate } from 'react-router-dom'
import { useAuth } from '@features/auth'
import { paths } from '@shared/routing/paths'
import { PageLoading } from '@shared/ui/page-loading'

/** `/` → кабинет если сессия есть, иначе логин. */
export function HomeRedirect() {
  const { session, ready } = useAuth()

  if (!ready) {
    return <PageLoading />
  }

  return (
    <Navigate
      to={session ? paths.cabinet.root.url() : paths.auth.login.url()}
      replace
    />
  )
}
