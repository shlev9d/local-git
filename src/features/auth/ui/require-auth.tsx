import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthSession } from '../model'

type Props = {
  children: ReactNode
}

export function RequireAuth({ children }: Props) {
  const location = useLocation()
  const { session, ready } = useAuthSession()

  if (!ready) {
    return (
      <Box
        sx={{
          minHeight: '40vh',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <CircularProgress size={32} />
      </Box>
    )
  }

  if (!session) {
    return <Navigate to="/auth/login" replace state={{ from: location }} />
  }

  return children
}
