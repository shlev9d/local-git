import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { paths } from '@shared/routing/paths'
import { PageLoading } from '@shared/ui/page-loading'
import { useAuth } from '../model'

type Props = {
  children: ReactNode
}

/** Страницы для незалогиненных: login / register / forgot. */
export function RequireGuest({ children }: Props) {
  const { session, ready } = useAuth()

  if (!ready) {
    return <PageLoading />
  }

  if (session) {
    return <Navigate to={paths.cabinet.root.url()} replace />
  }

  return children
}
