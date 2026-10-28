import { Navigate, type RouteObject } from 'react-router-dom'
import { paths } from '@shared/routing/paths'

/** Старые URL → актуальные `/auth/*`. */
export const legacyRoutes: RouteObject[] = [
  {
    path: paths.legacy.register.path,
    element: <Navigate to={paths.auth.register.url()} replace />,
  },
  {
    path: paths.legacy.forgotPassword.path,
    element: <Navigate to={paths.auth.forgotPassword.url()} replace />,
  },
  {
    path: paths.legacy.resetPassword.path,
    element: <Navigate to={paths.auth.resetPassword.url()} replace />,
  },
  {
    path: paths.legacy.cabinetLogin.path,
    element: <Navigate to={paths.auth.login.url()} replace />,
  },
]
