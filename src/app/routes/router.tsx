import { Outlet, createBrowserRouter } from 'react-router-dom'
import { paths } from '@shared/routing/paths'
import { authRoutes } from './auth-routes'
import { cabinetRoutes } from './cabinet-routes'
import { HomeRedirect } from './home-redirect'
import { legacyRoutes } from './legacy-routes'
import { NotFoundPage } from './not-found-page'
import { RouteErrorPage } from './route-error-page'
import { visitorRoutes } from './visitor-routes'

export const appRouter = createBrowserRouter([
  {
    element: <Outlet />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: paths.home.root.path, element: <HomeRedirect /> },
      ...authRoutes,
      ...legacyRoutes,
      ...visitorRoutes,
      ...cabinetRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
