import type { RouteObject } from 'react-router-dom'
import { VisitorPage } from '@pages/visitor'
import { paths } from '@shared/routing/paths'

/** Публичный экран посетителя — без RequireAuth. */
export const visitorRoutes: RouteObject[] = [
  { path: paths.visitor.session.path, element: <VisitorPage /> },
]
