import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { PageLoading } from '@shared/ui/page-loading'
import { useAuthSession } from '../model'

type Props = {
  children: ReactNode
}

export function RequireAuth({ children }: Props) {
  const location = useLocation()
  const { session, ready } = useAuthSession()

  if (!ready) {
    return <PageLoading />
  }

  if (!session) {
    return <Navigate to="/auth/login" replace state={{ from: location }} />
  }

  return children
}
