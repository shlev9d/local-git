import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { isCabinetAuthenticated } from '../model/auth'

type Props = {
  children: ReactNode
}

export function RequireAuth({ children }: Props) {
  const location = useLocation()

  if (!isCabinetAuthenticated()) {
    return <Navigate to="/" replace state={{ from: location }} />
  }

  return children
}
