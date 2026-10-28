import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@features/auth'
import { appRouter } from './router'

export function AppRoutes() {
  return (
    <AuthProvider>
      <RouterProvider router={appRouter} />
    </AuthProvider>
  )
}
