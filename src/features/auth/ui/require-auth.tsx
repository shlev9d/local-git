import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { paths } from '@shared/routing/paths'
import { PageLoading } from '@shared/ui/page-loading'
import { useAuth } from '../model'

type Props = {
  children: ReactNode
}

export function RequireAuth({ children }: Props) {
  const location = useLocation()
  const { session, ready } = useAuth()

  if (!ready) {
    return <PageLoading />
  }

  if (!session) {
    return <Navigate to={paths.auth.login.url()} replace state={{ from: location }} />
  }

  return children
}
